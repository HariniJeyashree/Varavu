import uuid
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Expense, AuditLog
from schemas import ExpenseCreate, ExpenseOut
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/expenses", tags=["Expense Management"])

@router.get("", response_model=List[ExpenseOut])
def list_expenses(
    business_id: str = DEMO_BUSINESS_ID,
    filter_period: str = Query("Today", description="Today, Yesterday, This Week, This Month, All"),
    category: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(Expense).filter(Expense.business_id == business_id)

    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)

    if filter_period == "Today":
        query = query.filter(Expense.created_at >= today_start)
    elif filter_period == "Yesterday":
        yesterday_start = today_start - timedelta(days=1)
        query = query.filter(Expense.created_at >= yesterday_start, Expense.created_at < today_start)
    elif filter_period == "This Week":
        week_start = today_start - timedelta(days=7)
        query = query.filter(Expense.created_at >= week_start)
    elif filter_period == "This Month":
        month_start = datetime(now.year, now.month, 1)
        query = query.filter(Expense.created_at >= month_start)

    if category and category != "all":
        query = query.filter(Expense.category == category)

    return query.order_by(Expense.created_at.desc()).limit(limit).all()

@router.post("", response_model=ExpenseOut)
def add_expense(data: ExpenseCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    exp = Expense(
        id=str(uuid.uuid4()),
        business_id=business_id,
        category=data.category,
        amount=data.amount,
        description=data.description,
        payment_method=data.payment_method,
        created_at=now
    )
    db.add(exp)
    db.add(AuditLog(
        id=str(uuid.uuid4()),
        business_id=business_id,
        action="EXPENSE_ADDED",
        entity_type="Expense",
        entity_id=exp.id,
        details=f"Expense of ₹{data.amount} ({data.category}) recorded",
        created_at=now
    ))
    db.commit()
    db.refresh(exp)
    return exp

@router.get("/summary")
def get_expense_summary(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    week_start = today_start - timedelta(days=7)

    today_expenses = db.query(Expense).filter(Expense.business_id == business_id, Expense.created_at >= today_start).all()
    week_expenses = db.query(Expense).filter(Expense.business_id == business_id, Expense.created_at >= week_start).all()

    categories_breakdown = {}
    for e in week_expenses:
        categories_breakdown[e.category] = categories_breakdown.get(e.category, 0.0) + e.amount

    return {
        "today_total": sum(e.amount for e in today_expenses),
        "week_total": sum(e.amount for e in week_expenses),
        "categories": categories_breakdown
    }

@router.delete("/{exp_id}")
def delete_expense(exp_id: str, db: Session = Depends(get_db)):
    exp = db.query(Expense).filter(Expense.id == exp_id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found")
    db.delete(exp)
    db.commit()
    return {"success": True, "message": "Expense deleted"}
