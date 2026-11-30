import datetime
from sqlalchemy.orm import Session
from models import (
    Business, Product, Customer, Transaction, TransactionItem,
    Expense, CreditLedger, InventoryMovement, AuditLog
)

DEMO_BUSINESS_ID = "demo-biz-varavu-001"

def seed_database(db: Session, force_reset: bool = False):
    existing = db.query(Business).filter(Business.id == DEMO_BUSINESS_ID).first()
    if existing:
        if not force_reset:
            return existing
        # Clean existing demo business records
        db.query(AuditLog).filter(AuditLog.business_id == DEMO_BUSINESS_ID).delete()
        db.query(InventoryMovement).filter(InventoryMovement.business_id == DEMO_BUSINESS_ID).delete()
        db.query(CreditLedger).filter(CreditLedger.business_id == DEMO_BUSINESS_ID).delete()
        db.query(Expense).filter(Expense.business_id == DEMO_BUSINESS_ID).delete()
        
        # Delete transaction items
        tx_ids = [tx.id for tx in db.query(Transaction.id).filter(Transaction.business_id == DEMO_BUSINESS_ID).all()]
        if tx_ids:
            db.query(TransactionItem).filter(TransactionItem.transaction_id.in_(tx_ids)).delete(synchronize_session=False)
        db.query(Transaction).filter(Transaction.business_id == DEMO_BUSINESS_ID).delete()
        db.query(Product).filter(Product.business_id == DEMO_BUSINESS_ID).delete()
        db.query(Customer).filter(Customer.business_id == DEMO_BUSINESS_ID).delete()
        db.query(Business).filter(Business.id == DEMO_BUSINESS_ID).delete()
        db.commit()

    now = datetime.datetime.utcnow()
    today_start = datetime.datetime(now.year, now.month, now.day, 6, 0, 0)

    # 1. Create Business
    biz = Business(
        id=DEMO_BUSINESS_ID,
        business_name="Sri Murugan Tea & Kirana",
        business_type="Tea Stall & Kirana Store",
        owner_name="Karthik Pandian",
        preferred_language="Tamil",
        currency="INR",
        created_at=today_start - datetime.timedelta(days=30)
    )
    db.add(biz)
    db.flush()

    # 2. Create Products
    products_data = [
        {"id": "prod-tea", "name": "Tea", "category": "Beverages", "selling_price": 10.0, "purchase_price": 4.0, "current_stock": 180.0, "low_stock_threshold": 40.0, "unit": "cup"},
        {"id": "prod-coffee", "name": "Coffee", "category": "Beverages", "selling_price": 15.0, "purchase_price": 6.0, "current_stock": 95.0, "low_stock_threshold": 30.0, "unit": "cup"},
        {"id": "prod-milk", "name": "Milk", "category": "Dairy", "selling_price": 30.0, "purchase_price": 24.0, "current_stock": 3.0, "low_stock_threshold": 8.0, "unit": "litre"}, # LOW STOCK!
        {"id": "prod-bread", "name": "Bread", "category": "Bakery", "selling_price": 40.0, "purchase_price": 30.0, "current_stock": 4.0, "low_stock_threshold": 6.0, "unit": "packet"}, # LOW STOCK!
        {"id": "prod-biscuits", "name": "Biscuits", "category": "Snacks", "selling_price": 10.0, "purchase_price": 7.0, "current_stock": 45.0, "low_stock_threshold": 15.0, "unit": "packet"},
        {"id": "prod-rice", "name": "Rice", "category": "Grains", "selling_price": 60.0, "purchase_price": 48.0, "current_stock": 65.0, "low_stock_threshold": 20.0, "unit": "kg"},
        {"id": "prod-sugar", "name": "Sugar", "category": "Grocery", "selling_price": 45.0, "purchase_price": 36.0, "current_stock": 2.0, "low_stock_threshold": 10.0, "unit": "kg"}, # LOW STOCK!
        {"id": "prod-oil", "name": "Cooking Oil", "category": "Grocery", "selling_price": 150.0, "purchase_price": 125.0, "current_stock": 18.0, "low_stock_threshold": 5.0, "unit": "litre"},
    ]

    for p in products_data:
        prod = Product(
            id=p["id"],
            business_id=biz.id,
            name=p["name"],
            category=p["category"],
            selling_price=p["selling_price"],
            purchase_price=p["purchase_price"],
            current_stock=p["current_stock"],
            low_stock_threshold=p["low_stock_threshold"],
            unit=p["unit"],
            created_at=today_start - datetime.timedelta(days=30)
        )
        db.add(prod)
    db.flush()

    # 3. Create Customers
    customers_data = [
        {"id": "cust-kumar", "name": "Kumar", "phone_optional": "+91 98401 23456", "outstanding_balance": 350.0},
        {"id": "cust-ravi", "name": "Ravi", "phone_optional": "+91 98402 34567", "outstanding_balance": 600.0},
        {"id": "cust-priya", "name": "Priya", "phone_optional": "+91 98403 45678", "outstanding_balance": 150.0},
        {"id": "cust-meena", "name": "Meena", "phone_optional": "+91 98404 56789", "outstanding_balance": 0.0},
    ]

    for c in customers_data:
        cust = Customer(
            id=c["id"],
            business_id=biz.id,
            name=c["name"],
            phone_optional=c["phone_optional"],
            outstanding_balance=c["outstanding_balance"],
            created_at=today_start - datetime.timedelta(days=20)
        )
        db.add(cust)
    db.flush()

    # 4. Create Historical Sales (last 6 days) to populate weekly trends
    # Mon: 3800, Tue: 4200, Wed: 4850, Thu: 4100, Fri: 4600, Sat: 5200, Sun: 4400
    for days_ago, day_target in [(6, 3800), (5, 4200), (4, 4100), (3, 4600), (2, 5200), (1, 4400)]:
        tx_time = today_start - datetime.timedelta(days=days_ago, hours=-4)
        tx = Transaction(
            id=f"tx-hist-{days_ago}-1",
            business_id=biz.id,
            type="sale",
            total_amount=day_target,
            payment_method="cash",
            amount_paid=day_target,
            amount_due=0.0,
            notes=f"Consolidated daily sales for {tx_time.strftime('%a')}",
            source="demo",
            status="completed",
            created_at=tx_time
        )
        db.add(tx)
        item1 = TransactionItem(
            id=f"item-hist-{days_ago}-1",
            transaction_id=tx.id,
            product_id="prod-tea",
            quantity=float(day_target // 20),
            unit_price=10.0,
            subtotal=float(day_target // 2)
        )
        item2 = TransactionItem(
            id=f"item-hist-{days_ago}-2",
            transaction_id=tx.id,
            product_id="prod-coffee",
            quantity=float((day_target // 2) // 15),
            unit_price=15.0,
            subtotal=float(day_target // 2)
        )
        db.add(item1)
        db.add(item2)

    # 5. Create Today's Realistic Transactions
    today_txs = [
        {
            "id": "tx-today-1",
            "type": "sale",
            "total_amount": 200.0,
            "payment_method": "cash",
            "amount_paid": 200.0,
            "amount_due": 0.0,
            "source": "voice",
            "original_transcript": "Inniku 15 tea and 5 biscuits kuduthen cash vanginen",
            "time_offset_hours": 1,
            "items": [
                {"product_id": "prod-tea", "qty": 15.0, "price": 10.0, "subtotal": 150.0},
                {"product_id": "prod-biscuits", "qty": 5.0, "price": 10.0, "subtotal": 50.0},
            ]
        },
        {
            "id": "tx-today-2",
            "type": "sale",
            "total_amount": 230.0,
            "payment_method": "upi",
            "amount_paid": 230.0,
            "amount_due": 0.0,
            "source": "manual",
            "original_transcript": None,
            "time_offset_hours": 2,
            "items": [
                {"product_id": "prod-coffee", "qty": 10.0, "price": 15.0, "subtotal": 150.0},
                {"product_id": "prod-bread", "qty": 2.0, "price": 40.0, "subtotal": 80.0},
            ]
        },
        {
            "id": "tx-today-3",
            "type": "credit_sale",
            "total_amount": 350.0,
            "payment_method": "credit",
            "amount_paid": 0.0,
            "amount_due": 350.0,
            "customer_id_optional": "cust-kumar",
            "source": "voice",
            "original_transcript": "Kumar 350 rupees udhaar vangittu porar",
            "notes": "Kumar bought 10 tea and 2 packets of oil (partial credit)",
            "time_offset_hours": 3,
            "items": [
                {"product_id": "prod-tea", "qty": 5.0, "price": 10.0, "subtotal": 50.0},
                {"product_id": "prod-oil", "qty": 2.0, "price": 150.0, "subtotal": 300.0},
            ]
        },
        {
            "id": "tx-today-4",
            "type": "payment_received",
            "total_amount": 500.0,
            "payment_method": "cash",
            "amount_paid": 500.0,
            "amount_due": 0.0,
            "customer_id_optional": "cust-ravi",
            "source": "voice",
            "original_transcript": "Ravi 500 rupees cash payment panninar",
            "notes": "Partial credit clearance for Ravi",
            "time_offset_hours": 4,
            "items": []
        },
        {
            "id": "tx-today-5",
            "type": "sale",
            "total_amount": 500.0,
            "payment_method": "cash",
            "amount_paid": 500.0,
            "amount_due": 0.0,
            "source": "voice",
            "original_transcript": "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.",
            "time_offset_hours": 5,
            "items": [
                {"product_id": "prod-tea", "qty": 20.0, "price": 10.0, "subtotal": 200.0},
                {"product_id": "prod-coffee", "qty": 20.0, "price": 15.0, "subtotal": 300.0},
            ]
        },
        {
            "id": "tx-today-6",
            "type": "sale",
            "total_amount": 3070.0,
            "payment_method": "cash",
            "amount_paid": 3070.0,
            "amount_due": 0.0,
            "source": "demo",
            "notes": "Morning rush hours kirana counter sales",
            "time_offset_hours": 6,
            "items": [
                {"product_id": "prod-rice", "qty": 30.0, "price": 60.0, "subtotal": 1800.0},
                {"product_id": "prod-tea", "qty": 77.0, "price": 10.0, "subtotal": 770.0},
                {"product_id": "prod-coffee", "qty": 33.0, "price": 15.0, "subtotal": 500.0},
            ]
        }
    ]

    for t in today_txs:
        tx = Transaction(
            id=t["id"],
            business_id=biz.id,
            type=t["type"],
            total_amount=t["total_amount"],
            payment_method=t["payment_method"],
            amount_paid=t["amount_paid"],
            amount_due=t["amount_due"],
            customer_id_optional=t.get("customer_id_optional"),
            notes=t.get("notes"),
            source=t["source"],
            original_transcript=t.get("original_transcript"),
            status="completed",
            created_at=today_start + datetime.timedelta(hours=t["time_offset_hours"])
        )
        db.add(tx)
        for idx, it in enumerate(t.get("items", [])):
            item = TransactionItem(
                id=f"{t['id']}-item-{idx}",
                transaction_id=tx.id,
                product_id=it["product_id"],
                quantity=it["qty"],
                unit_price=it["price"],
                subtotal=it["subtotal"]
            )
            db.add(item)
            # Add inventory movement
            inv = InventoryMovement(
                id=f"inv-mov-{t['id']}-{idx}",
                business_id=biz.id,
                product_id=it["product_id"],
                movement_type="sale",
                quantity=-it["qty"],
                reference_transaction_id_optional=tx.id,
                notes=f"Sold via transaction {tx.id}",
                created_at=tx.created_at
            )
            db.add(inv)

    # 6. Create Expenses for Today & Earlier
    expenses_data = [
        {"id": "exp-today-1", "category": "transport", "amount": 250.0, "description": "Auto fare for morning wholesale market trip", "payment_method": "cash", "days_ago": 0, "hours": 2},
        {"id": "exp-today-2", "category": "stock_purchase", "amount": 900.0, "description": "30L fresh milk delivery from local dairy", "payment_method": "cash", "days_ago": 0, "hours": 1},
        {"id": "exp-past-1", "category": "electricity", "amount": 1200.0, "description": "TNEB commercial meter power bill", "payment_method": "upi", "days_ago": 3, "hours": 4},
        {"id": "exp-past-2", "category": "staff", "amount": 500.0, "description": "Tea master assistant daily wages", "payment_method": "cash", "days_ago": 1, "hours": 8},
        {"id": "exp-past-3", "category": "maintenance", "amount": 350.0, "description": "Tea boiler burner valve cleaning & service", "payment_method": "cash", "days_ago": 5, "hours": 6},
    ]

    for exp in expenses_data:
        e = Expense(
            id=exp["id"],
            business_id=biz.id,
            category=exp["category"],
            amount=exp["amount"],
            description=exp["description"],
            payment_method=exp["payment_method"],
            created_at=today_start - datetime.timedelta(days=exp["days_ago"], hours=-exp["hours"])
        )
        db.add(e)

    # 7. Create Credit Ledger Entries
    credit_entries = [
        {"id": "c-led-1", "customer_id": "cust-kumar", "entry_type": "credit_given", "amount": 350.0, "description": "Credit purchase: 5 tea, 2 cooking oil", "days_ago": 0},
        {"id": "c-led-2", "customer_id": "cust-ravi", "entry_type": "credit_given", "amount": 1100.0, "description": "Monthly kirana groceries credit", "days_ago": 4},
        {"id": "c-led-3", "customer_id": "cust-ravi", "entry_type": "payment_received", "amount": 500.0, "description": "Cash payment on credit balance", "days_ago": 0},
        {"id": "c-led-4", "customer_id": "cust-priya", "entry_type": "credit_given", "amount": 150.0, "description": "Emergency grocery items", "days_ago": 2},
    ]

    for cl in credit_entries:
        entry = CreditLedger(
            id=cl["id"],
            business_id=biz.id,
            customer_id=cl["customer_id"],
            entry_type=cl["entry_type"],
            amount=cl["amount"],
            description=cl["description"],
            created_at=today_start - datetime.timedelta(days=cl["days_ago"])
        )
        db.add(entry)

    # 8. Create Audit Logs
    audit = AuditLog(
        id="audit-1",
        business_id=biz.id,
        action="INITIAL_SEED",
        entity_type="SYSTEM",
        entity_id=biz.id,
        details="Demo business seeded with products, transactions, and customers",
        created_at=today_start
    )
    db.add(audit)

    db.commit()
    return biz
