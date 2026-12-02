import uuid
from datetime import timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from database import get_db
from models import Expense
from schemas import ExpenseCreate, ExpenseOut
from seed_data import DEMO_BUSINESS_ID
from services import BaseService

router = APIRouter(prefix="/api/expenses", tags=["Expense Management"])


@router.get("", response_model=List[ExpenseOut])
def list_expenses(
    business_id: str = DEMO_BUSINESS_ID,
    filter_period: str = Query("Today", description="Today, Yesterday, This Week, This Month, All"),
    category: Optional[str] = None,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    query = db.query(Expense).filter(Expense.business_id == business_id)
    start_dt, end_dt = BaseService.period_bounds(filter_period)
    if start_dt:
        query = query.filter(Expense.created_at >= start_dt)
    if end_dt:
        query = query.filter(Expense.created_at < end_dt)
    if category and category != "all":
        query = query.filter(Expense.category == category)
    return query.order_by(Expense.created_at.desc()).limit(limit).all()


@router.post("", response_model=ExpenseOut)
def add_expense(data: ExpenseCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    svc = BaseService(db, business_id)
    exp = Expense(id=str(uuid.uuid4()), business_id=business_id, created_at=svc.now(), **data.model_dump())
    db.add(exp)
    svc.log_audit("EXPENSE_ADDED", "Expense", exp.id, f"Expense of ₹{data.amount} ({data.category}) recorded")
    db.commit()
    db.refresh(exp)
    return exp


@router.get("/summary")
def get_expense_summary(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    today = BaseService.today_start()
    week_expenses = db.query(Expense).filter(
        Expense.business_id == business_id, Expense.created_at >= today - timedelta(days=7)
    ).all()
    today_total = sum(e.amount for e in week_expenses if e.created_at >= today)
    categories: dict[str, float] = {}
    for e in week_expenses:
        categories[e.category] = categories.get(e.category, 0.0) + e.amount
    return {"today_total": today_total, "week_total": sum(e.amount for e in week_expenses), "categories": categories}


@router.delete("/{exp_id}")
def delete_expense(exp_id: str, db: Session = Depends(get_db)):
    exp = BaseService(db).get_or_404(Expense, exp_id, "Expense")
    db.delete(exp)
    db.commit()
    return {"success": True, "message": "Expense deleted"}
