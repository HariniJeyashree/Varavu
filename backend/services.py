import os
import uuid
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple
from fastapi import HTTPException
from sqlalchemy.orm import Session
from models import (
    AuditLog, Business, CreditLedger, Customer, Expense,
    InventoryMovement, Product, Transaction, TransactionItem
)
from schemas import TransactionOut
from seed_data import DEMO_BUSINESS_ID, seed_database


def deep_serialize(value: Any) -> Any:
    """Recursively convert nested structures, rounding floats and formatting datetimes."""
    if isinstance(value, dict):
        return {k: deep_serialize(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [deep_serialize(v) for v in value]
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, float):
        return round(value, 2)
    return value


def evaluate_metric_tree(node: Dict[str, Any]) -> Dict[str, Any]:
    """Recursively evaluate a hierarchical KPI tree of signed leaf/branch nodes."""
    children = node.get("children") or []
    if not children:
        val = float(node.get("value", 0.0)) * float(node.get("sign", 1.0))
        return {**node, "computed": round(val, 2)}

    evaluated_children = [evaluate_metric_tree(child) for child in children]
    total = sum(child["computed"] for child in evaluated_children) * float(node.get("sign", 1.0))
    return {**node, "children": evaluated_children, "computed": round(total, 2)}


class BaseService:
    """Shared database repository & serialization helpers for domain services."""

    def __init__(self, db: Session, business_id: str = DEMO_BUSINESS_ID):
        self.db = db
        self.business_id = business_id or DEMO_BUSINESS_ID

    @staticmethod
    def now() -> datetime:
        return datetime.utcnow()

    @classmethod
    def today_start(cls) -> datetime:
        n = cls.now()
        return datetime(n.year, n.month, n.day)

    @classmethod
    def period_bounds(cls, period: str) -> Tuple[Optional[datetime], Optional[datetime]]:
        today = cls.today_start()
        if period == "Today":
            return today, None
        if period == "Yesterday":
            return today - timedelta(days=1), today
        if period == "This Week":
            return today - timedelta(days=7), None
        if period == "This Month":
            return datetime(today.year, today.month, 1), None
        return None, None

    def get_or_404(self, model: Any, entity_id: str, label: str) -> Any:
        obj = self.db.query(model).filter(model.id == entity_id).first()
        if not obj:
            raise HTTPException(status_code=404, detail=f"{label} not found")
        return obj

    def ensure_business(self) -> Business:
        biz = self.db.query(Business).filter(Business.id == self.business_id).first()
        if not biz:
            biz = seed_database(self.db)
            self.business_id = biz.id
        return biz

    def log_audit(self, action: str, entity_type: str, entity_id: Optional[str], details: str) -> None:
        self.db.add(AuditLog(
            id=str(uuid.uuid4()),
            business_id=self.business_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
            created_at=self.now(),
        ))

    @staticmethod
    def serialize_product(p: Product) -> Dict[str, Any]:
        return {
            "id": p.id, "business_id": p.business_id, "name": p.name,
            "category": p.category, "selling_price": p.selling_price,
            "purchase_price": p.purchase_price, "current_stock": p.current_stock,
            "low_stock_threshold": p.low_stock_threshold, "unit": p.unit,
            "created_at": p.created_at,
            "is_low_stock": p.current_stock <= p.low_stock_threshold,
        }

    @staticmethod
    def serialize_tx(t: Transaction) -> TransactionOut:
        return TransactionOut(
            id=t.id, business_id=t.business_id, type=t.type,
            total_amount=t.total_amount, payment_method=t.payment_method,
            amount_paid=t.amount_paid, amount_due=t.amount_due,
            customer_id_optional=t.customer_id_optional, notes=t.notes,
            source=t.source, original_transcript=t.original_transcript,
            status=t.status, created_at=t.created_at,
            customer_name=t.customer.name if t.customer else None,
            items=[
                {
                    "id": it.id, "transaction_id": it.transaction_id,
                    "product_id": it.product_id,
                    "product_name": it.product.name if it.product else (it.product_name or "Item"),
                    "quantity": it.quantity, "unit_price": it.unit_price,
                    "subtotal": it.subtotal,
                }
                for it in t.items
            ],
        )


class LedgerService(BaseService):
    """Handles sales, credit sales, reversals, expenses, and customer payments."""

    def resolve_customer(self, customer_id: Optional[str] = None, customer_name: Optional[str] = None, create_if_missing: bool = False) -> Optional[Customer]:
        if customer_id:
            cust = self.db.query(Customer).filter(Customer.id == customer_id).first()
            if cust:
                return cust
        if customer_name and customer_name.strip():
            clean = customer_name.strip()
            cust = self.db.query(Customer).filter(
                Customer.business_id == self.business_id,
                Customer.name.ilike(f"%{clean}%"),
            ).first()
            if cust:
                return cust
            if create_if_missing:
                cust = Customer(
                    id=str(uuid.uuid4()), business_id=self.business_id,
                    name=clean, outstanding_balance=0.0, created_at=self.now(),
                )
                self.db.add(cust)
                self.db.flush()
                return cust
        return None

    def record_transaction(
        self,
        tx_type: str,
        total_amount: float,
        payment_method: str,
        amount_paid: float,
        amount_due: float,
        items: List[Any],
        customer_id: Optional[str] = None,
        customer_name: Optional[str] = None,
        notes: Optional[str] = None,
        source: str = "voice",
        original_transcript: Optional[str] = None,
    ) -> Transaction:
        now = self.now()
        customer = self.resolve_customer(customer_id, customer_name, create_if_missing=(amount_due > 0))
        tx = Transaction(
            id=str(uuid.uuid4()), business_id=self.business_id, type=tx_type,
            total_amount=total_amount, payment_method=payment_method or "cash",
            amount_paid=amount_paid, amount_due=amount_due,
            customer_id_optional=customer.id if customer else None,
            notes=notes, source=source, original_transcript=original_transcript,
            status="completed", created_at=now,
        )
        self.db.add(tx)
        self.db.flush()

        for it in items:
            pid = getattr(it, "product_id", None)
            pname = getattr(it, "product_name", None)
            qty = float(getattr(it, "quantity", 1.0))
            uprice = float(getattr(it, "unit_price", 0.0))
            sub = float(getattr(it, "subtotal", qty * uprice))

            prod = self.db.query(Product).filter(Product.id == pid).first() if pid else None
            if not prod and pname:
                prod = self.db.query(Product).filter(
                    Product.business_id == self.business_id, Product.name.ilike(f"%{pname}%")
                ).first()

            self.db.add(TransactionItem(
                id=str(uuid.uuid4()), transaction_id=tx.id,
                product_id=prod.id if prod else None,
                product_name=prod.name if prod else pname,
                quantity=qty, unit_price=uprice, subtotal=sub,
            ))
            if prod:
                prod.current_stock = max(0.0, prod.current_stock - qty)
                self.db.add(InventoryMovement(
                    id=str(uuid.uuid4()), business_id=self.business_id, product_id=prod.id,
                    movement_type="sale", quantity=-qty, reference_transaction_id_optional=tx.id,
                    notes=f"{source.capitalize()} sale deduction for tx {tx.id}", created_at=now,
                ))

        if customer and amount_due > 0:
            customer.outstanding_balance += amount_due
            self.db.add(CreditLedger(
                id=str(uuid.uuid4()), business_id=self.business_id, customer_id=customer.id,
                transaction_id_optional=tx.id, entry_type="credit_given", amount=amount_due,
                description=f"Udhaar (credit) on {source} sale {tx.id}", created_at=now,
            ))

        self.log_audit(
            f"TRANSACTION_{source.upper()}_CREATED", "Transaction", tx.id,
            f"Transaction completed. Total: ₹{total_amount}, Paid: ₹{amount_paid}",
        )
        self.db.commit()
        self.db.refresh(tx)
        return tx

    def record_customer_payment(
        self,
        amount: float,
        payment_method: str = "cash",
        customer_id: Optional[str] = None,
        customer_name: Optional[str] = None,
        notes: Optional[str] = None,
        source: str = "manual",
        original_transcript: Optional[str] = None,
    ) -> Tuple[Transaction, Optional[Customer]]:
        now = self.now()
        customer = self.resolve_customer(customer_id, customer_name, create_if_missing=False)
        tx = Transaction(
            id=str(uuid.uuid4()),
            business_id=customer.business_id if customer else self.business_id,
            type="payment_received", total_amount=amount, payment_method=payment_method or "cash",
            amount_paid=amount, amount_due=0.0,
            customer_id_optional=customer.id if customer else None,
            notes=notes or "Customer payment received", source=source,
            original_transcript=original_transcript, status="completed", created_at=now,
        )
        self.db.add(tx)

        if customer:
            prev = customer.outstanding_balance
            customer.outstanding_balance = max(0.0, customer.outstanding_balance - amount)
            self.business_id = customer.business_id
            self.db.add(CreditLedger(
                id=str(uuid.uuid4()), business_id=customer.business_id, customer_id=customer.id,
                transaction_id_optional=tx.id, entry_type="payment_received", amount=amount,
                description=f"Received payment of ₹{amount} via {(payment_method or 'cash').upper()}",
                created_at=now,
            ))
            self.log_audit(
                "CUSTOMER_PAYMENT_RECORDED", "Customer", customer.id,
                f"Payment of ₹{amount} recorded for {customer.name}. Balance: ₹{prev} -> ₹{customer.outstanding_balance}",
            )

        self.db.commit()
        self.db.refresh(tx)
        return tx, customer

    def reverse_transaction(self, tx_id: str) -> Transaction:
        tx = self.get_or_404(Transaction, tx_id, "Transaction")
        if tx.status == "reversed":
            raise HTTPException(status_code=400, detail="Transaction already reversed")

        self.business_id = tx.business_id
        now = self.now()
        tx.status = "reversed"

        for it in tx.items:
            if it.product_id:
                prod = self.db.query(Product).filter(Product.id == it.product_id).first()
                if prod:
                    prod.current_stock += it.quantity
                    self.db.add(InventoryMovement(
                        id=str(uuid.uuid4()), business_id=tx.business_id, product_id=prod.id,
                        movement_type="reversal", quantity=it.quantity,
                        reference_transaction_id_optional=tx.id,
                        notes=f"Restored stock from reversed transaction {tx.id}", created_at=now,
                    ))

        if tx.customer_id_optional and tx.amount_due > 0:
            cust = self.db.query(Customer).filter(Customer.id == tx.customer_id_optional).first()
            if cust:
                cust.outstanding_balance = max(0.0, cust.outstanding_balance - tx.amount_due)
                self.db.add(CreditLedger(
                    id=str(uuid.uuid4()), business_id=tx.business_id, customer_id=cust.id,
                    transaction_id_optional=tx.id, entry_type="credit_reversal",
                    amount=-tx.amount_due, description=f"Reversal of credit transaction {tx.id}",
                    created_at=now,
                ))

        self.log_audit("TRANSACTION_REVERSED", "Transaction", tx.id, f"Transaction {tx.id} of ₹{tx.total_amount} reversed")
        self.db.commit()
        return tx


class AnalyticsService(BaseService):
    """Aggregates real-time dashboard metrics, KPI trees, insights, and smart alerts."""

    def _aggregate_items(self, txs: List[Transaction]) -> Tuple[List[Dict[str, Any]], float]:
        tx_ids = [t.id for t in txs]
        if not tx_ids:
            return [], 0.0
        items_map: Dict[str, Dict[str, Any]] = {}
        total_cogs = 0.0
        for item in self.db.query(TransactionItem).filter(TransactionItem.transaction_id.in_(tx_ids)).all():
            pid = item.product_id or "unknown"
            if pid not in items_map:
                items_map[pid] = {
                    "product_id": pid,
                    "product_name": item.product.name if item.product else "Item",
                    "quantity_sold": 0.0,
                    "quantity": 0.0,
                    "revenue": 0.0,
                    "unit": item.product.unit if item.product else "unit",
                }
            items_map[pid]["quantity_sold"] += item.quantity
            items_map[pid]["quantity"] += item.quantity
            items_map[pid]["revenue"] += item.subtotal
            if item.product:
                total_cogs += item.quantity * item.product.purchase_price
        ranked = sorted(items_map.values(), key=lambda x: x["revenue"], reverse=True)
        return ranked, total_cogs

    def _growth_pct(self, today_sales: float, today: datetime) -> Tuple[float, float]:
        yest_txs = self.db.query(Transaction).filter(
            Transaction.business_id == self.business_id,
            Transaction.created_at >= today - timedelta(days=1),
            Transaction.created_at < today,
            Transaction.status == "completed",
        ).all()
        yesterday_sales = sum(t.total_amount for t in yest_txs)
        growth = round(((today_sales - yesterday_sales) / yesterday_sales) * 100, 1) if yesterday_sales > 0 else 0.0
        return yesterday_sales, growth

    def build_context(self) -> Dict[str, Any]:
        biz = self.ensure_business()
        today = self.today_start()
        week_start = today - timedelta(days=6)

        products = self.db.query(Product).filter(Product.business_id == self.business_id).all()
        customers = self.db.query(Customer).filter(Customer.business_id == self.business_id).all()
        week_txs = self.db.query(Transaction).filter(
            Transaction.business_id == self.business_id,
            Transaction.created_at >= week_start,
            Transaction.status == "completed",
        ).order_by(Transaction.created_at.desc()).all()
        today_txs = [t for t in week_txs if t.created_at >= today]
        today_exps = self.db.query(Expense).filter(
            Expense.business_id == self.business_id, Expense.created_at >= today
        ).all()
        today_ledger = self.db.query(CreditLedger).filter(
            CreditLedger.business_id == self.business_id, CreditLedger.created_at >= today
        ).all()

        week_top, _ = self._aggregate_items(week_txs)
        today_top, _ = self._aggregate_items(today_txs)
        today_sales = sum(t.total_amount for t in today_txs)
        _, growth_pct = self._growth_pct(today_sales, today)

        return {
            "business_name": biz.business_name,
            "products": [self.serialize_product(p) for p in products],
            "customers": [
                {"id": c.id, "name": c.name, "outstanding_balance": c.outstanding_balance}
                for c in customers
            ],
            "today_sales": today_sales,
            "today_expenses": sum(e.amount for e in today_exps),
            "today_expense_items": [
                {"category": e.category, "amount": e.amount, "description": e.description}
                for e in today_exps
            ],
            "cash_received": sum(t.amount_paid for t in today_txs),
            "pending_credit": sum(c.outstanding_balance for c in customers),
            "sales_growth_pct": growth_pct,
            "top_products": today_top,
            "week_top_products": week_top,
            "today_credit_ledger": [
                {"customer_id": l.customer_id, "entry_type": l.entry_type, "amount": l.amount}
                for l in today_ledger
            ],
        }

    def dashboard_summary(self) -> Dict[str, Any]:
        biz = self.ensure_business()
        today = self.today_start()
        today_txs = self.db.query(Transaction).filter(
            Transaction.business_id == self.business_id,
            Transaction.created_at >= today,
            Transaction.status == "completed",
        ).order_by(Transaction.created_at.desc()).all()

        today_sales = sum(t.total_amount for t in today_txs)
        cash_received = sum(t.amount_paid for t in today_txs)
        _, sales_growth = self._growth_pct(today_sales, today)

        today_expenses = sum(
            e.amount for e in self.db.query(Expense).filter(
                Expense.business_id == self.business_id, Expense.created_at >= today
            ).all()
        )
        customers = self.db.query(Customer).filter(Customer.business_id == self.business_id).all()
        products = self.db.query(Product).filter(Product.business_id == self.business_id).all()
        low_stock = [p for p in products if p.current_stock <= p.low_stock_threshold]

        weekly_sales = []
        for i in range(6, -1, -1):
            d_start = today - timedelta(days=i)
            d_txs = self.db.query(Transaction).filter(
                Transaction.business_id == self.business_id,
                Transaction.created_at >= d_start,
                Transaction.created_at < d_start + timedelta(days=1),
                Transaction.status == "completed",
            ).all()
            weekly_sales.append({
                "day": d_start.strftime("%a"),
                "date": d_start.strftime("%d %b"),
                "amount": sum(t.total_amount for t in d_txs),
                "order_count": len(d_txs),
            })

        top_ranked, _ = self._aggregate_items(today_txs)
        top_products = [
            {k: item[k] for k in ("product_id", "product_name", "quantity_sold", "revenue", "unit")}
            for item in top_ranked[:5]
        ]

        lead_item = top_products[0]["product_name"] if top_products else "Your counter"
        if low_stock:
            low_names = ", ".join(p.name for p in low_stock[:2])
            ai_insight = (
                f"{lead_item} is your best-selling product today. {low_names} stock is getting low."
                if top_products else f"{low_names} stock is getting low. Consider restocking soon."
            )
        else:
            trend_msg = f"trending {sales_growth:+.1f}% vs yesterday" if sales_growth else "tracking steadily today"
            ai_insight = f"All inventory levels are healthy. Today's sales are {trend_msg}."

        pending_actions = [f"Restock {p.name} ({p.current_stock} {p.unit} remaining)" for p in low_stock]
        for c in sorted(customers, key=lambda x: x.outstanding_balance, reverse=True)[:2]:
            if c.outstanding_balance > 0:
                pending_actions.append(f"Follow up with {c.name} for ₹{int(c.outstanding_balance)} pending credit")

        return {
            "business_name": biz.business_name,
            "owner_name": biz.owner_name,
            "today_sales": today_sales,
            "today_expenses": today_expenses,
            "estimated_profit": max(0.0, today_sales - today_expenses),
            "cash_received": cash_received,
            "pending_credit": sum(c.outstanding_balance for c in customers),
            "total_products": len(products),
            "low_stock_count": len(low_stock),
            "today_orders_count": len(today_txs),
            "sales_growth_pct": sales_growth,
            "recent_transactions": [self.serialize_tx(t) for t in today_txs[:5]],
            "weekly_sales": weekly_sales,
            "top_products": top_products,
            "ai_insight": ai_insight,
            "pending_actions": pending_actions,
            "ai_status": "connected" if os.getenv("OPENAI_API_KEY") else "demo_mode",
        }

    def insights_report(self) -> Dict[str, Any]:
        week_start = self.today_start() - timedelta(days=7)
        week_txs = self.db.query(Transaction).filter(
            Transaction.business_id == self.business_id,
            Transaction.created_at >= week_start,
            Transaction.status == "completed",
        ).all()
        week_exps = self.db.query(Expense).filter(
            Expense.business_id == self.business_id, Expense.created_at >= week_start
        ).all()

        week_rev = sum(t.total_amount for t in week_txs)
        best_sellers, total_cogs = self._aggregate_items(week_txs)
        operating_exps = sum(e.amount for e in week_exps if e.category != "stock_purchase")

        kpi_tree = evaluate_metric_tree({
            "name": "net_operating_result",
            "children": [
                {
                    "name": "gross_profit",
                    "children": [
                        {"name": "sales_revenue", "value": week_rev, "sign": 1},
                        {"name": "estimated_cogs", "value": total_cogs, "sign": -1},
                    ],
                },
                {"name": "operating_expenses", "value": operating_exps, "sign": -1},
            ],
        })
        gross_profit = max(0.0, kpi_tree["children"][0]["computed"])

        sold_ids = {item["product_id"] for item in best_sellers}
        all_prods = self.db.query(Product).filter(Product.business_id == self.business_id).all()
        slow_movers = [
            {
                "product_id": p.id, "product_name": p.name,
                "current_stock": p.current_stock, "unit": p.unit, "days_without_sale": 7,
            }
            for p in all_prods if p.id not in sold_ids
        ]

        customers = self.db.query(Customer).filter(Customer.business_id == self.business_id).all()
        top_debtors = [
            {"name": c.name, "balance": c.outstanding_balance, "phone": c.phone_optional}
            for c in sorted(customers, key=lambda x: x.outstanding_balance, reverse=True)
            if c.outstanding_balance > 0
        ]

        return deep_serialize({
            "period": "Last 7 Days",
            "sales_revenue": week_rev,
            "cash_received": sum(t.amount_paid for t in week_txs),
            "outstanding_credit_issued": sum(t.amount_due for t in week_txs),
            "total_operating_expenses": sum(e.amount for e in week_exps),
            "estimated_cogs": total_cogs,
            "estimated_gross_profit": gross_profit,
            "estimated_net_operating_result": gross_profit - operating_exps,
            "total_customer_debt": sum(c.outstanding_balance for c in customers),
            "top_debtors": top_debtors,
            "best_sellers": best_sellers[:5],
            "slow_movers": slow_movers[:4],
            "calculation_notes": (
                "Estimated Gross Profit is computed as Sales Revenue minus Cost of Goods Sold (COGS). "
                "Net Operating Result deducts utility, transport, rent, and staff operating expenses."
            ),
        })

    def smart_alerts(self) -> List[Dict[str, Any]]:
        alerts: List[Dict[str, Any]] = []
        today = self.today_start()

        low_stock = self.db.query(Product).filter(
            Product.business_id == self.business_id,
            Product.current_stock <= Product.low_stock_threshold,
        ).all()
        for p in low_stock:
            suggested = max(10.0, p.low_stock_threshold * 2)
            alerts.append({
                "id": f"alert-stock-{p.id}", "type": "warning", "category": "Low Stock",
                "title": f"{p.name} stock is critically low ({p.current_stock} {p.unit} remaining)",
                "what_happened": f"{p.name} stock dropped to {p.current_stock} {p.unit}, below your safety threshold of {p.low_stock_threshold} {p.unit}.",
                "why_it_matters": "You risk running out of stock during peak morning or evening customer hours.",
                "suggested_action": f"Restock {int(suggested)} {p.unit} from your local wholesale supplier.",
                "action_label": "Restock Now", "action_link": "/inventory", "timestamp": "Active Now",
            })

        debtors = self.db.query(Customer).filter(
            Customer.business_id == self.business_id, Customer.outstanding_balance >= 300.0
        ).all()
        for c in debtors:
            alerts.append({
                "id": f"alert-credit-{c.id}", "type": "info", "category": "Customer Credit (Udhaar)",
                "title": f"Follow up with {c.name} for ₹{int(c.outstanding_balance)} pending credit",
                "what_happened": f"{c.name} has an outstanding credit balance of ₹{int(c.outstanding_balance)}.",
                "why_it_matters": "Collecting overdue khata credit keeps working capital liquid for daily inventory restocking.",
                "suggested_action": "Send polite payment reminder via WhatsApp or voice note.",
                "action_label": "Send Reminder", "action_link": "/customers", "timestamp": "Review Today",
            })

        high_exps = self.db.query(Expense).filter(
            Expense.business_id == self.business_id, Expense.amount >= 800.0,
            Expense.created_at >= today - timedelta(days=3),
        ).all()
        for e in high_exps:
            alerts.append({
                "id": f"alert-exp-{e.id}", "type": "notice", "category": "Expense Alert",
                "title": f"High {e.category.replace('_', ' ').title()} expense: ₹{int(e.amount)}",
                "what_happened": f"A notable expense of ₹{int(e.amount)} was recorded for '{e.description or e.category}'.",
                "why_it_matters": "This constitutes a major portion of recent operational expenditure.",
                "suggested_action": "Verify bill receipt and ensure it is accounted for in monthly profit calculations.",
                "action_label": "View Expenses", "action_link": "/expenses",
                "timestamp": e.created_at.strftime("%d %b"),
            })

        today_sales = sum(
            t.total_amount for t in self.db.query(Transaction).filter(
                Transaction.business_id == self.business_id,
                Transaction.created_at >= today, Transaction.status == "completed",
            ).all()
        )
        _, growth = self._growth_pct(today_sales, today)
        trend_phrase = (
            f"Today's sales (₹{int(today_sales):,}) are trending {growth:+.1f}% compared to yesterday."
            if growth else f"Today's recorded sales total ₹{int(today_sales):,} with steady collections."
        )
        alerts.append({
            "id": "alert-daily-recap", "type": "success", "category": "Daily Recap",
            "title": "Business operations on track",
            "what_happened": trend_phrase,
            "why_it_matters": "Consistent daily record keeping helps maintain accurate inventory and tax-ready accounts.",
            "suggested_action": "Check evening counter cash before closing shop.",
            "action_label": "View Dashboard", "action_link": "/", "timestamp": "Today",
        })
        return alerts
