import urllib.parse
import uuid
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Business, CreditLedger, Customer
from schemas import CreditLedgerOut, CustomerCreate, CustomerOut, CustomerPaymentRecord
from seed_data import DEMO_BUSINESS_ID
from services import BaseService, LedgerService

router = APIRouter(prefix="/api/customers", tags=["Customers & Credit (Udhaar)"])


@router.get("", response_model=List[CustomerOut])
def list_customers(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    return (
        db.query(Customer)
        .filter(Customer.business_id == business_id)
        .order_by(Customer.outstanding_balance.desc())
        .all()
    )


@router.post("", response_model=CustomerOut)
def add_customer(data: CustomerCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    now = BaseService.now()
    cust = Customer(
        id=str(uuid.uuid4()), business_id=business_id, name=data.name,
        phone_optional=data.phone_optional,
        outstanding_balance=data.outstanding_balance or 0.0, created_at=now,
    )
    db.add(cust)
    if data.outstanding_balance and data.outstanding_balance > 0:
        db.add(CreditLedger(
            id=str(uuid.uuid4()), business_id=business_id, customer_id=cust.id,
            entry_type="initial_balance", amount=data.outstanding_balance,
            description="Opening balance", created_at=now,
        ))
    db.commit()
    db.refresh(cust)
    return cust


@router.get("/{cust_id}/ledger", response_model=List[CreditLedgerOut])
def get_customer_ledger(cust_id: str, db: Session = Depends(get_db)):
    entries = (
        db.query(CreditLedger)
        .filter(CreditLedger.customer_id == cust_id)
        .order_by(CreditLedger.created_at.desc())
        .all()
    )
    return [
        CreditLedgerOut(
            id=e.id, business_id=e.business_id, customer_id=e.customer_id,
            customer_name=e.customer.name if e.customer else None,
            transaction_id_optional=e.transaction_id_optional,
            entry_type=e.entry_type, amount=e.amount,
            description=e.description, created_at=e.created_at,
        )
        for e in entries
    ]


@router.post("/{cust_id}/payment")
def record_customer_payment(cust_id: str, data: CustomerPaymentRecord, db: Session = Depends(get_db)):
    svc = LedgerService(db)
    cust = svc.get_or_404(Customer, cust_id, "Customer")
    _, updated_cust = svc.record_customer_payment(
        amount=data.amount, payment_method=data.payment_method,
        customer_id=cust.id, notes=data.notes or "Payment received for credit settlement",
        source="manual",
    )
    bal = updated_cust.outstanding_balance if updated_cust else 0.0
    return {
        "success": True,
        "message": f"Payment of ₹{int(data.amount)} recorded for {cust.name}. Remaining balance: ₹{int(bal)}.",
        "remaining_balance": bal,
    }


@router.get("/{cust_id}/reminder")
def generate_payment_reminder(cust_id: str, lang: str = "Tamil", db: Session = Depends(get_db)):
    cust = BaseService(db).get_or_404(Customer, cust_id, "Customer")
    biz = db.query(Business).filter(Business.id == cust.business_id).first()
    shop_name = biz.business_name if biz else "Our Shop"
    amt = int(cust.outstanding_balance)
    low_lang = lang.lower()

    if "ta" in low_lang or "tamil" in low_lang:
        text = f"வணக்கம் {cust.name}, {shop_name}-ல் உங்கள் நிலுவைத் தொகை ₹{amt}. தயவுசெய்து செலுத்தவும். நன்றி!"
    elif "hi" in low_lang or "hindi" in low_lang:
        text = f"नमस्ते {cust.name}, {shop_name} में आपका बकाया बैलेंस ₹{amt} है। कृपया भुगतान करें। धन्यवाद!"
    else:
        text = f"Hello {cust.name}, polite reminder that your pending balance at {shop_name} is ₹{amt}. Thank you for your continued business!"

    wa_url = None
    if cust.phone_optional:
        digits = "".join(ch for ch in cust.phone_optional if ch.isdigit())
        if digits:
            wa_url = f"https://wa.me/{digits}?text={urllib.parse.quote(text)}"

    return {
        "customer_name": cust.name,
        "phone": cust.phone_optional,
        "outstanding_balance": cust.outstanding_balance,
        "template": text,
        "whatsapp_url": wa_url,
    }
