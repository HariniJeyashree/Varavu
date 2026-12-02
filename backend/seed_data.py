import datetime
from sqlalchemy.orm import Session
from models import (
    Business, Product, Customer, Transaction, TransactionItem,
    Expense, CreditLedger, InventoryMovement, AuditLog
)

DEMO_BUSINESS_ID = "demo-biz-varavu-001"


def _clear_business_records(db: Session, business_id: str) -> None:
    """Delete all entities associated with a business in safe dependency order."""
    tx_ids = [tx.id for tx in db.query(Transaction.id).filter(Transaction.business_id == business_id).all()]
    if tx_ids:
        db.query(TransactionItem).filter(TransactionItem.transaction_id.in_(tx_ids)).delete(synchronize_session=False)
    for model in (AuditLog, InventoryMovement, CreditLedger, Expense, Transaction, Product, Customer):
        db.query(model).filter(model.business_id == business_id).delete()
    db.query(Business).filter(Business.id == business_id).delete()
    db.commit()


def seed_database(db: Session, force_reset: bool = False) -> Business:
    """Seed realistic Indian retail demo data, refreshing stale dates automatically."""
    now = datetime.datetime.utcnow()
    today_start = datetime.datetime(now.year, now.month, now.day)
    anchor = datetime.datetime(now.year, now.month, now.day, 6, 0, 0)

    existing = db.query(Business).filter(Business.id == DEMO_BUSINESS_ID).first()
    if existing:
        if not force_reset:
            has_today_tx = db.query(Transaction.id).filter(
                Transaction.business_id == DEMO_BUSINESS_ID,
                Transaction.created_at >= today_start,
            ).first()
            stale_demo_tx = db.query(Transaction.id).filter(Transaction.id == "tx-today-1").first()
            if has_today_tx or not stale_demo_tx:
                return existing
        _clear_business_records(db, DEMO_BUSINESS_ID)

    biz = Business(
        id=DEMO_BUSINESS_ID,
        business_name="Sri Murugan Tea & Kirana",
        business_type="Tea Stall & Kirana Store",
        owner_name="Karthik Pandian",
        preferred_language="Tamil",
        currency="INR",
        created_at=anchor - datetime.timedelta(days=30),
    )
    db.add(biz)
    db.flush()

    products = [
        ("prod-tea", "Tea", "Beverages", 10.0, 4.0, 180.0, 40.0, "cup"),
        ("prod-coffee", "Coffee", "Beverages", 15.0, 6.0, 95.0, 30.0, "cup"),
        ("prod-milk", "Milk", "Dairy", 30.0, 24.0, 3.0, 8.0, "litre"),
        ("prod-bread", "Bread", "Bakery", 40.0, 30.0, 4.0, 6.0, "packet"),
        ("prod-biscuits", "Biscuits", "Snacks", 10.0, 7.0, 45.0, 15.0, "packet"),
        ("prod-rice", "Rice", "Grains", 60.0, 48.0, 65.0, 20.0, "kg"),
        ("prod-sugar", "Sugar", "Grocery", 45.0, 36.0, 2.0, 10.0, "kg"),
        ("prod-oil", "Cooking Oil", "Grocery", 150.0, 125.0, 18.0, 5.0, "litre"),
    ]
    for pid, name, cat, sp, pp, stk, th, unit in products:
        db.add(Product(
            id=pid, business_id=biz.id, name=name, category=cat,
            selling_price=sp, purchase_price=pp, current_stock=stk,
            low_stock_threshold=th, unit=unit, created_at=anchor - datetime.timedelta(days=30),
        ))

    customers = [
        ("cust-kumar", "Kumar", "+91 98401 23456", 350.0),
        ("cust-ravi", "Ravi", "+91 98402 34567", 600.0),
        ("cust-priya", "Priya", "+91 98403 45678", 150.0),
        ("cust-meena", "Meena", "+91 98404 56789", 0.0),
    ]
    for cid, name, phone, bal in customers:
        db.add(Customer(
            id=cid, business_id=biz.id, name=name, phone_optional=phone,
            outstanding_balance=bal, created_at=anchor - datetime.timedelta(days=20),
        ))
    db.flush()

    for days_ago, target in [(6, 3800), (5, 4200), (4, 4100), (3, 4600), (2, 5200), (1, 4400)]:
        tx_time = anchor - datetime.timedelta(days=days_ago, hours=-4)
        tx = Transaction(
            id=f"tx-hist-{days_ago}-1", business_id=biz.id, type="sale",
            total_amount=target, payment_method="cash", amount_paid=target, amount_due=0.0,
            notes=f"Consolidated daily sales for {tx_time.strftime('%a')}",
            source="demo", status="completed", created_at=tx_time,
        )
        db.add(tx)
        db.add(TransactionItem(
            id=f"item-hist-{days_ago}-1", transaction_id=tx.id, product_id="prod-tea",
            quantity=float(target // 20), unit_price=10.0, subtotal=float(target // 2),
        ))
        db.add(TransactionItem(
            id=f"item-hist-{days_ago}-2", transaction_id=tx.id, product_id="prod-coffee",
            quantity=float((target // 2) // 15), unit_price=15.0, subtotal=float(target // 2),
        ))

    today_txs = [
        ("tx-today-1", "sale", 200.0, "cash", 200.0, 0.0, None, None, "voice",
         "Inniku 15 tea and 5 biscuits kuduthen cash vanginen", 1,
         [("prod-tea", 15.0, 10.0, 150.0), ("prod-biscuits", 5.0, 10.0, 50.0)]),
        ("tx-today-2", "sale", 230.0, "upi", 230.0, 0.0, None, None, "manual", None, 2,
         [("prod-coffee", 10.0, 15.0, 150.0), ("prod-bread", 2.0, 40.0, 80.0)]),
        ("tx-today-3", "credit_sale", 350.0, "credit", 0.0, 350.0, "cust-kumar",
         "Kumar bought 5 tea and 2 packets of oil (credit)", "voice",
         "Kumar 350 rupees udhaar vangittu porar", 3,
         [("prod-tea", 5.0, 10.0, 50.0), ("prod-oil", 2.0, 150.0, 300.0)]),
        ("tx-today-4", "payment_received", 500.0, "cash", 500.0, 0.0, "cust-ravi",
         "Partial credit clearance for Ravi", "voice",
         "Ravi 500 rupees cash payment panninar", 4, []),
        ("tx-today-5", "sale", 500.0, "cash", 500.0, 0.0, None, None, "voice",
         "Inniku 20 tea and 20 coffee sale panninen. Cash 500 vanginen.", 5,
         [("prod-tea", 20.0, 10.0, 200.0), ("prod-coffee", 20.0, 15.0, 300.0)]),
        ("tx-today-6", "sale", 3070.0, "cash", 3070.0, 0.0, None,
         "Morning rush hours kirana counter sales", "demo", None, 6,
         [("prod-rice", 30.0, 60.0, 1800.0), ("prod-tea", 77.0, 10.0, 770.0), ("prod-coffee", 33.0, 15.0, 500.0)]),
    ]
    for tid, ttype, tot, pm, paid, due, cid, notes, src, orig, hrs, items in today_txs:
        tx_dt = anchor + datetime.timedelta(hours=hrs)
        db.add(Transaction(
            id=tid, business_id=biz.id, type=ttype, total_amount=tot, payment_method=pm,
            amount_paid=paid, amount_due=due, customer_id_optional=cid, notes=notes,
            source=src, original_transcript=orig, status="completed", created_at=tx_dt,
        ))
        for idx, (pid, qty, price, sub) in enumerate(items):
            db.add(TransactionItem(
                id=f"{tid}-item-{idx}", transaction_id=tid, product_id=pid,
                quantity=qty, unit_price=price, subtotal=sub,
            ))
            db.add(InventoryMovement(
                id=f"inv-mov-{tid}-{idx}", business_id=biz.id, product_id=pid,
                movement_type="sale", quantity=-qty, reference_transaction_id_optional=tid,
                notes=f"Sold via transaction {tid}", created_at=tx_dt,
            ))

    expenses = [
        ("exp-today-1", "transport", 250.0, "Auto fare for morning wholesale market trip", "cash", 0, 2),
        ("exp-today-2", "stock_purchase", 900.0, "30L fresh milk delivery from local dairy", "cash", 0, 1),
        ("exp-past-1", "electricity", 1200.0, "TNEB commercial meter power bill", "upi", 3, 4),
        ("exp-past-2", "staff", 500.0, "Tea master assistant daily wages", "cash", 1, 8),
        ("exp-past-3", "maintenance", 350.0, "Tea boiler burner valve cleaning & service", "cash", 5, 6),
    ]
    for eid, cat, amt, desc, pm, d_ago, hrs in expenses:
        db.add(Expense(
            id=eid, business_id=biz.id, category=cat, amount=amt, description=desc,
            payment_method=pm, created_at=anchor - datetime.timedelta(days=d_ago, hours=-hrs),
        ))

    credit_entries = [
        ("c-led-1", "cust-kumar", "credit_given", 350.0, "Credit purchase: 5 tea, 2 cooking oil", 0),
        ("c-led-2", "cust-ravi", "credit_given", 1100.0, "Monthly kirana groceries credit", 4),
        ("c-led-3", "cust-ravi", "payment_received", 500.0, "Cash payment on credit balance", 0),
        ("c-led-4", "cust-priya", "credit_given", 150.0, "Emergency grocery items", 2),
    ]
    for clid, cid, etype, amt, desc, d_ago in credit_entries:
        db.add(CreditLedger(
            id=clid, business_id=biz.id, customer_id=cid, entry_type=etype,
            amount=amt, description=desc, created_at=anchor - datetime.timedelta(days=d_ago),
        ))

    db.add(AuditLog(
        id="audit-1", business_id=biz.id, action="INITIAL_SEED", entity_type="SYSTEM",
        entity_id=biz.id, details="Demo business seeded with products, transactions, and customers",
        created_at=anchor,
    ))
    db.commit()
    return biz
