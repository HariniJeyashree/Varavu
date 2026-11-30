import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Business, Product, Customer, Transaction, TransactionItem, InventoryMovement, CreditLedger, AuditLog
from schemas import TransactionCreate, TransactionOut
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/transactions", tags=["Sales & Transactions"])

@router.get("", response_model=List[TransactionOut])
def list_transactions(
    business_id: str = DEMO_BUSINESS_ID,
    filter_period: str = Query("Today", description="Today, Yesterday, This Week, This Month, All"),
    search: Optional[str] = None,
    tx_type: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).filter(Transaction.business_id == business_id)

    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)

    if filter_period == "Today":
        query = query.filter(Transaction.created_at >= today_start)
    elif filter_period == "Yesterday":
        yesterday_start = today_start - timedelta(days=1)
        query = query.filter(Transaction.created_at >= yesterday_start, Transaction.created_at < today_start)
    elif filter_period == "This Week":
        week_start = today_start - timedelta(days=7)
        query = query.filter(Transaction.created_at >= week_start)
    elif filter_period == "This Month":
        month_start = datetime(now.year, now.month, 1)
        query = query.filter(Transaction.created_at >= month_start)

    if tx_type:
        query = query.filter(Transaction.type == tx_type)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.join(Transaction.customer, isouter=True).filter(
            (Transaction.notes.ilike(term)) |
            (Transaction.original_transcript.ilike(term)) |
            (Customer.name.ilike(term)) |
            (Transaction.id.ilike(term))
        )

    txs = query.order_by(Transaction.created_at.desc()).limit(limit).all()

    result = []
    for t in txs:
        result.append(TransactionOut(
            id=t.id,
            business_id=t.business_id,
            type=t.type,
            total_amount=t.total_amount,
            payment_method=t.payment_method,
            amount_paid=t.amount_paid,
            amount_due=t.amount_due,
            customer_id_optional=t.customer_id_optional,
            notes=t.notes,
            source=t.source,
            original_transcript=t.original_transcript,
            status=t.status,
            created_at=t.created_at,
            customer_name=t.customer.name if t.customer else None,
            items=[
                {
                    "id": it.id,
                    "transaction_id": it.transaction_id,
                    "product_id": it.product_id,
                    "product_name": it.product.name if it.product else "Item",
                    "quantity": it.quantity,
                    "unit_price": it.unit_price,
                    "subtotal": it.subtotal
                } for it in t.items
            ]
        ))
    return result

@router.post("", response_model=TransactionOut)
def create_manual_transaction(data: TransactionCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    tx = Transaction(
        id=str(uuid.uuid4()),
        business_id=business_id,
        type=data.type,
        total_amount=data.total_amount,
        payment_method=data.payment_method,
        amount_paid=data.amount_paid,
        amount_due=data.amount_due,
        customer_id_optional=data.customer_id_optional,
        notes=data.notes,
        source="manual",
        status="completed",
        created_at=now
    )
    db.add(tx)
    db.flush()

    for item_data in data.items:
        it = TransactionItem(
            id=str(uuid.uuid4()),
            transaction_id=tx.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            subtotal=item_data.subtotal
        )
        db.add(it)
        if item_data.product_id:
            prod = db.query(Product).filter(Product.id == item_data.product_id).first()
            if prod:
                prod.current_stock = max(0.0, prod.current_stock - item_data.quantity)
                db.add(InventoryMovement(
                    id=str(uuid.uuid4()),
                    business_id=business_id,
                    product_id=prod.id,
                    movement_type="sale",
                    quantity=-item_data.quantity,
                    reference_transaction_id_optional=tx.id,
                    notes=f"Manual sale deduction for tx {tx.id}",
                    created_at=now
                ))

    if data.customer_id_optional and data.amount_due > 0:
        cust = db.query(Customer).filter(Customer.id == data.customer_id_optional).first()
        if cust:
            cust.outstanding_balance += data.amount_due
            db.add(CreditLedger(
                id=str(uuid.uuid4()),
                business_id=business_id,
                customer_id=cust.id,
                transaction_id_optional=tx.id,
                entry_type="credit_given",
                amount=data.amount_due,
                description=f"Manual credit sale: {tx.id}",
                created_at=now
            ))

    db.add(AuditLog(
        id=str(uuid.uuid4()),
        business_id=business_id,
        action="TRANSACTION_MANUAL_CREATED",
        entity_type="Transaction",
        entity_id=tx.id,
        details=f"Manual transaction of ₹{data.total_amount} created",
        created_at=now
    ))

    db.commit()
    db.refresh(tx)
    return TransactionOut(
        id=tx.id,
        business_id=tx.business_id,
        type=tx.type,
        total_amount=tx.total_amount,
        payment_method=tx.payment_method,
        amount_paid=tx.amount_paid,
        amount_due=tx.amount_due,
        customer_id_optional=tx.customer_id_optional,
        notes=tx.notes,
        source=tx.source,
        status=tx.status,
        created_at=tx.created_at,
        customer_name=tx.customer.name if tx.customer else None,
        items=[]
    )

@router.post("/{tx_id}/reverse")
def reverse_transaction(tx_id: str, db: Session = Depends(get_db)):
    tx = db.query(Transaction).filter(Transaction.id == tx_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if tx.status == "reversed":
        raise HTTPException(status_code=400, detail="Transaction already reversed")

    now = datetime.utcnow()
    tx.status = "reversed"

    # Restore inventory
    for it in tx.items:
        if it.product_id:
            prod = db.query(Product).filter(Product.id == it.product_id).first()
            if prod:
                prod.current_stock += it.quantity
                db.add(InventoryMovement(
                    id=str(uuid.uuid4()),
                    business_id=tx.business_id,
                    product_id=prod.id,
                    movement_type="reversal",
                    quantity=it.quantity,
                    reference_transaction_id_optional=tx.id,
                    notes=f"Restored stock from reversed transaction {tx.id}",
                    created_at=now
                ))

    # Reverse credit if applicable
    if tx.customer_id_optional and tx.amount_due > 0:
        cust = db.query(Customer).filter(Customer.id == tx.customer_id_optional).first()
        if cust:
            cust.outstanding_balance = max(0.0, cust.outstanding_balance - tx.amount_due)
            db.add(CreditLedger(
                id=str(uuid.uuid4()),
                business_id=tx.business_id,
                customer_id=cust.id,
                transaction_id_optional=tx.id,
                entry_type="credit_reversal",
                amount=-tx.amount_due,
                description=f"Reversal of credit transaction {tx.id}",
                created_at=now
            ))

    db.add(AuditLog(
        id=str(uuid.uuid4()),
        business_id=tx.business_id,
        action="TRANSACTION_REVERSED",
        entity_type="Transaction",
        entity_id=tx.id,
        details=f"Transaction {tx.id} of ₹{tx.total_amount} reversed",
        created_at=now
    ))

    db.commit()
    return {"success": True, "message": f"Transaction {tx.id} reversed successfully"}
