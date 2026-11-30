import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Customer, CreditLedger, Transaction, AuditLog, Business
from schemas import CustomerCreate, CustomerUpdate, CustomerOut, CustomerPaymentRecord, CreditLedgerOut
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/customers", tags=["Customers & Credit (Udhaar)"])

@router.get("", response_model=List[CustomerOut])
def list_customers(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    customers = db.query(Customer).filter(Customer.business_id == business_id).order_by(Customer.outstanding_balance.desc()).all()
    return customers

@router.post("", response_model=CustomerOut)
def add_customer(data: CustomerCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    cust = Customer(
        id=str(uuid.uuid4()),
        business_id=business_id,
        name=data.name,
        phone_optional=data.phone_optional,
        outstanding_balance=data.outstanding_balance or 0.0,
        created_at=datetime.utcnow()
    )
    db.add(cust)
    if data.outstanding_balance and data.outstanding_balance > 0:
        db.add(CreditLedger(
            id=str(uuid.uuid4()),
            business_id=business_id,
            customer_id=cust.id,
            entry_type="initial_balance",
            amount=data.outstanding_balance,
            description="Opening balance",
            created_at=datetime.utcnow()
        ))
    db.commit()
    db.refresh(cust)
    return cust

@router.get("/{cust_id}/ledger", response_model=List[CreditLedgerOut])
def get_customer_ledger(cust_id: str, db: Session = Depends(get_db)):
    entries = db.query(CreditLedger).filter(CreditLedger.customer_id == cust_id).order_by(CreditLedger.created_at.desc()).all()
    result = []
    for e in entries:
        result.append(CreditLedgerOut(
            id=e.id,
            business_id=e.business_id,
            customer_id=e.customer_id,
            customer_name=e.customer.name if e.customer else None,
            transaction_id_optional=e.transaction_id_optional,
            entry_type=e.entry_type,
            amount=e.amount,
            description=e.description,
            created_at=e.created_at
        ))
    return result

@router.post("/{cust_id}/payment")
def record_customer_payment(cust_id: str, data: CustomerPaymentRecord, db: Session = Depends(get_db)):
    cust = db.query(Customer).filter(Customer.id == cust_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")

    now = datetime.utcnow()
    prev_balance = cust.outstanding_balance
    cust.outstanding_balance = max(0.0, cust.outstanding_balance - data.amount)

    tx = Transaction(
        id=str(uuid.uuid4()),
        business_id=cust.business_id,
        type="payment_received",
        total_amount=data.amount,
        payment_method=data.payment_method,
        amount_paid=data.amount,
        amount_due=0.0,
        customer_id_optional=cust.id,
        notes=data.notes or f"Payment received for credit settlement",
        source="manual",
        status="completed",
        created_at=now
    )
    db.add(tx)

    db.add(CreditLedger(
        id=str(uuid.uuid4()),
        business_id=cust.business_id,
        customer_id=cust.id,
        transaction_id_optional=tx.id,
        entry_type="payment_received",
        amount=data.amount,
        description=f"Received payment of ₹{data.amount} via {data.payment_method.upper()}",
        created_at=now
    ))

    db.add(AuditLog(
        id=str(uuid.uuid4()),
        business_id=cust.business_id,
        action="CUSTOMER_PAYMENT_RECORDED",
        entity_type="Customer",
        entity_id=cust.id,
        details=f"Payment of ₹{data.amount} recorded for {cust.name}. Balance: ₹{prev_balance} -> ₹{cust.outstanding_balance}",
        created_at=now
    ))

    db.commit()
    return {
        "success": True,
        "message": f"Payment of ₹{int(data.amount)} recorded for {cust.name}. Remaining balance: ₹{int(cust.outstanding_balance)}.",
        "remaining_balance": cust.outstanding_balance
    }

@router.get("/{cust_id}/reminder")
def generate_payment_reminder(cust_id: str, lang: str = "Tamil", db: Session = Depends(get_db)):
    cust = db.query(Customer).filter(Customer.id == cust_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")

    biz = db.query(Business).filter(Business.id == cust.business_id).first()
    shop_name = biz.business_name if biz else "Our Shop"

    amt = int(cust.outstanding_balance)
    if "ta" in lang.lower() or "tamil" in lang.lower():
        text = f"வணக்கம் {cust.name}, {shop_name}-ல் உங்கள் நிலுவைத் தொகை ₹{amt}. தயவுசெய்து செலுத்தவும். நன்றி!"
    elif "hi" in lang.lower() or "hindi" in lang.lower():
        text = f"नमस्ते {cust.name}, {shop_name} में आपका बकाया बैलेंस ₹{amt} है। कृपया भुगतान करें। धन्यवाद!"
    else:
        text = f"Hello {cust.name}, polite reminder that your pending balance at {shop_name} is ₹{amt}. Thank you for your continued business!"

    return {
        "customer_name": cust.name,
        "phone": cust.phone_optional,
        "outstanding_balance": cust.outstanding_balance,
        "template": text,
        "whatsapp_url": f"https://wa.me/{cust.phone_optional.replace(' ', '').replace('+', '')}?text={text}" if cust.phone_optional else None
    }
