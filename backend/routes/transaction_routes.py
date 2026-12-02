from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Customer, Transaction
from schemas import TransactionCreate, TransactionOut
from seed_data import DEMO_BUSINESS_ID
from services import BaseService, LedgerService

router = APIRouter(prefix="/api/transactions", tags=["Sales & Transactions"])


@router.get("", response_model=List[TransactionOut])
def list_transactions(
    business_id: str = DEMO_BUSINESS_ID,
    filter_period: str = Query("Today", description="Today, Yesterday, This Week, This Month, All"),
    search: Optional[str] = None,
    tx_type: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    query = db.query(Transaction).filter(Transaction.business_id == business_id)
    start_dt, end_dt = BaseService.period_bounds(filter_period)
    if start_dt:
        query = query.filter(Transaction.created_at >= start_dt)
    if end_dt:
        query = query.filter(Transaction.created_at < end_dt)
    if tx_type:
        query = query.filter(Transaction.type == tx_type)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.join(Transaction.customer, isouter=True).filter(
            Transaction.notes.ilike(term)
            | Transaction.original_transcript.ilike(term)
            | Customer.name.ilike(term)
            | Transaction.id.ilike(term)
        )
    txs = query.order_by(Transaction.created_at.desc()).limit(limit).all()
    return [BaseService.serialize_tx(t) for t in txs]


@router.post("", response_model=TransactionOut)
def create_manual_transaction(data: TransactionCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    svc = LedgerService(db, business_id)
    tx = svc.record_transaction(
        tx_type=data.type,
        total_amount=data.total_amount,
        payment_method=data.payment_method,
        amount_paid=data.amount_paid,
        amount_due=data.amount_due,
        items=data.items,
        customer_id=data.customer_id_optional,
        notes=data.notes,
        source="manual",
    )
    return svc.serialize_tx(tx)


@router.post("/{tx_id}/reverse")
def reverse_transaction(tx_id: str, db: Session = Depends(get_db)):
    tx = LedgerService(db).reverse_transaction(tx_id)
    return {"success": True, "message": f"Transaction {tx.id} reversed successfully"}
