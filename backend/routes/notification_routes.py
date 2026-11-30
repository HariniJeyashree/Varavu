from datetime import datetime, timedelta
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Product, Customer, Expense, Transaction
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/notifications", tags=["Notifications & Smart Alerts"])

@router.get("")
def get_smart_alerts(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    alerts = []

    # 1. Low-Stock Alerts
    low_stock_prods = db.query(Product).filter(
        Product.business_id == business_id,
        Product.current_stock <= Product.low_stock_threshold
    ).all()

    for p in low_stock_prods:
        deficit = p.low_stock_threshold - p.current_stock
        suggested_order = max(10.0, p.low_stock_threshold * 2)
        alerts.append({
            "id": f"alert-stock-{p.id}",
            "type": "warning",
            "category": "Low Stock",
            "title": f"{p.name} stock is critically low ({p.current_stock} {p.unit} remaining)",
            "what_happened": f"{p.name} stock dropped to {p.current_stock} {p.unit}, which is below your safety threshold of {p.low_stock_threshold} {p.unit}.",
            "why_it_matters": f"You risk running out of stock during peak morning or evening customer hours.",
            "suggested_action": f"Restock {int(suggested_order)} {p.unit} from your local wholesale supplier.",
            "action_label": "Restock Now",
            "action_link": "/inventory",
            "timestamp": "Active Now"
        })

    # 2. Outstanding Credit Reminders
    high_debt_customers = db.query(Customer).filter(
        Customer.business_id == business_id,
        Customer.outstanding_balance >= 300.0
    ).all()

    for c in high_debt_customers:
        alerts.append({
            "id": f"alert-credit-{c.id}",
            "type": "info",
            "category": "Customer Credit (Udhaar)",
            "title": f"Follow up with {c.name} for ₹{int(c.outstanding_balance)} pending credit",
            "what_happened": f"{c.name} has an outstanding credit balance of ₹{int(c.outstanding_balance)}.",
            "why_it_matters": f"Collecting overdue khata credit keeps working capital liquid for daily inventory restocking.",
            "suggested_action": f"Send polite payment reminder via WhatsApp or voice note.",
            "action_label": "Send Reminder",
            "action_link": "/customers",
            "timestamp": "Review Today"
        })

    # 3. High Operating Expense Alert
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    high_exps = db.query(Expense).filter(
        Expense.business_id == business_id,
        Expense.amount >= 800.0,
        Expense.created_at >= today_start - timedelta(days=3)
    ).all()

    for e in high_exps:
        alerts.append({
            "id": f"alert-exp-{e.id}",
            "type": "notice",
            "category": "Expense Alert",
            "title": f"High {e.category.capitalize()} expense: ₹{int(e.amount)}",
            "what_happened": f"A notable expense of ₹{int(e.amount)} was recorded for '{e.description or e.category}'.",
            "why_it_matters": f"This constitutes a major portion of recent operational expenditure.",
            "suggested_action": "Verify bill receipt and ensure it is accounted for in monthly profit calculations.",
            "action_label": "View Expenses",
            "action_link": "/expenses",
            "timestamp": e.created_at.strftime("%d %b")
        })

    # 4. Daily Business Summary
    alerts.append({
        "id": "alert-daily-recap",
        "type": "success",
        "category": "Daily Recap",
        "title": "Business operations on track",
        "what_happened": "Today's sales are trending 12% higher than yesterday with robust cash collections.",
        "why_it_matters": "Consistent daily record keeping helps maintain accurate inventory and tax-ready accounts.",
        "suggested_action": "Check evening counter cash before closing shop.",
        "action_label": "View Dashboard",
        "action_link": "/",
        "timestamp": "Today"
    })

    return alerts
