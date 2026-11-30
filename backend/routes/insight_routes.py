from datetime import datetime, timedelta
from typing import Dict, Any, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Business, Product, Customer, Transaction, TransactionItem, Expense
from schemas import BusinessQueryRequest, BusinessQueryResponse
from ai.business_memory import BusinessMemory
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/insights", tags=["Business Insights & Reports"])

@router.get("/report")
def get_insights_report(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    week_start = today_start - timedelta(days=7)
    month_start = datetime(now.year, now.month, 1)

    # 1. Weekly Transactions
    week_txs = db.query(Transaction).filter(
        Transaction.business_id == business_id,
        Transaction.created_at >= week_start,
        Transaction.status == "completed"
    ).all()

    week_sales_rev = sum(t.total_amount for t in week_txs)
    week_cash_rcvd = sum(t.amount_paid for t in week_txs)
    week_credit_issued = sum(t.amount_due for t in week_txs)

    # 2. Weekly Expenses
    week_exps = db.query(Expense).filter(
        Expense.business_id == business_id,
        Expense.created_at >= week_start
    ).all()
    week_expenses_total = sum(e.amount for e in week_exps)

    # 3. Cost of Goods Sold (COGS) Estimation
    # Based on items sold this week * purchase price
    week_tx_ids = [t.id for t in week_txs]
    total_cogs = 0.0
    item_sales_map = {}
    if week_tx_ids:
        items = db.query(TransactionItem).filter(TransactionItem.transaction_id.in_(week_tx_ids)).all()
        for item in items:
            if item.product_id not in item_sales_map:
                item_sales_map[item.product_id] = {
                    "product_id": item.product_id,
                    "product_name": item.product.name if item.product else "Item",
                    "quantity": 0.0,
                    "revenue": 0.0,
                    "unit": item.product.unit if item.product else "unit"
                }
            item_sales_map[item.product_id]["quantity"] += item.quantity
            item_sales_map[item.product_id]["revenue"] += item.subtotal
            if item.product:
                total_cogs += item.quantity * item.product.purchase_price

    # Estimated Gross Profit = Sales Revenue - COGS
    estimated_gross_profit = max(0.0, week_sales_rev - total_cogs)
    # Estimated Net Operating Result = Gross Profit - Operating Expenses (excluding stock purchase)
    operating_expenses = sum(e.amount for e in week_exps if e.category != "stock_purchase")
    estimated_net_operating = estimated_gross_profit - operating_expenses

    # 4. Best Selling Products (Ranked)
    best_sellers = sorted(item_sales_map.values(), key=lambda x: x["revenue"], reverse=True)[:5]

    # 5. Slow Moving Products (Items in stock with lowest sales in week)
    all_prods = db.query(Product).filter(Product.business_id == business_id).all()
    slow_movers = []
    for p in all_prods:
        if p.id not in item_sales_map:
            slow_movers.append({
                "product_id": p.id,
                "product_name": p.name,
                "current_stock": p.current_stock,
                "unit": p.unit,
                "days_without_sale": 7
            })

    # 6. Customer Credit Analysis
    customers = db.query(Customer).filter(Customer.business_id == business_id).all()
    total_outstanding = sum(c.outstanding_balance for c in customers)
    top_debtors = [
        {"name": c.name, "balance": c.outstanding_balance, "phone": c.phone_optional}
        for c in sorted(customers, key=lambda x: x.outstanding_balance, reverse=True)
        if c.outstanding_balance > 0
    ]

    return {
        "period": "Last 7 Days",
        "sales_revenue": week_sales_rev,
        "cash_received": week_cash_rcvd,
        "outstanding_credit_issued": week_credit_issued,
        "total_operating_expenses": week_expenses_total,
        "estimated_cogs": total_cogs,
        "estimated_gross_profit": estimated_gross_profit,
        "estimated_net_operating_result": estimated_net_operating,
        "total_customer_debt": total_outstanding,
        "top_debtors": top_debtors,
        "best_sellers": best_sellers,
        "slow_movers": slow_movers[:4],
        "calculation_notes": "Estimated Gross Profit is computed as Sales Revenue minus Cost of Goods Sold (COGS). Net Operating Result deducts utility, transport, rent, and staff operating expenses."
    }

@router.post("/query", response_model=BusinessQueryResponse)
def query_business_assistant(req: BusinessQueryRequest, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.id == req.business_id).first()
    biz_id = biz.id if biz else DEMO_BUSINESS_ID

    products = db.query(Product).filter(Product.business_id == biz_id).all()
    customers = db.query(Customer).filter(Customer.business_id == biz_id).all()

    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    today_txs = db.query(Transaction).filter(
        Transaction.business_id == biz_id,
        Transaction.created_at >= today_start,
        Transaction.status == "completed"
    ).all()

    today_sales = sum(t.total_amount for t in today_txs)
    today_expenses = sum(e.amount for e in db.query(Expense).filter(Expense.business_id == biz_id, Expense.created_at >= today_start).all())
    cash_received = sum(t.amount_paid for t in today_txs)
    pending_credit = sum(c.outstanding_balance for c in customers)

    context = {
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "selling_price": p.selling_price,
                "current_stock": p.current_stock,
                "low_stock_threshold": p.low_stock_threshold,
                "unit": p.unit
            } for p in products
        ],
        "customers": [
            {
                "id": c.id,
                "name": c.name,
                "outstanding_balance": c.outstanding_balance
            } for c in customers
        ],
        "today_sales": today_sales,
        "today_expenses": today_expenses,
        "cash_received": cash_received,
        "pending_credit": pending_credit,
    }

    answer_data = BusinessMemory.answer_question(req.question.lower(), context)
    return BusinessQueryResponse(**answer_data)
