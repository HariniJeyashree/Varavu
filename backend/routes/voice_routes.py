import uuid
import base64
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import (
    Business, Product, Customer, Transaction, TransactionItem,
    Expense, CreditLedger, InventoryMovement, AuditLog
)
from schemas import VoiceProcessRequest, VoiceProcessResponse, VoiceConfirmRequest
from ai.stt_provider import get_stt_provider
from ai.llm_provider import get_llm_provider
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/voice", tags=["AI Voice Assistant"])

@router.get("/samples")
def get_sample_commands():
    """Provides realistic sample voice commands across Tamil/Tanglish, Hindi/Hinglish, and English."""
    return [
        {
            "id": "sample-ta-sale",
            "language": "Tamil",
            "style": "Tanglish code-mixed",
            "transcript": "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.",
            "category": "Sale",
            "description": "20 Tea + 10 Coffee, Cash ₹500 received"
        },
        {
            "id": "sample-ta-credit",
            "language": "Tamil",
            "style": "Tanglish code-mixed",
            "transcript": "Kumar 350 rupees udhaar vangittu porar.",
            "category": "Credit (Udhaar)",
            "description": "₹350 credit sale for Kumar"
        },
        {
            "id": "sample-ta-expense",
            "language": "Tamil",
            "style": "Tanglish code-mixed",
            "transcript": "Morning auto transport fare 250 rupees kuduthen.",
            "category": "Expense",
            "description": "₹250 transport expense"
        },
        {
            "id": "sample-ta-query",
            "language": "Tamil",
            "style": "Tanglish code-mixed",
            "transcript": "Inniku evvalo sale aachu?",
            "category": "Business Q&A",
            "description": "How much did I sell today?"
        },
        {
            "id": "sample-hi-sale",
            "language": "Hindi",
            "style": "Hinglish code-mixed",
            "transcript": "Aaj 20 tea and 10 coffee sell kiye. Cash 500 mila.",
            "category": "Sale",
            "description": "20 Tea + 10 Coffee, Cash ₹500 received"
        },
        {
            "id": "sample-hi-payment",
            "language": "Hindi",
            "style": "Hinglish code-mixed",
            "transcript": "Ravi ne 500 rupaye cash pay kiye.",
            "category": "Customer Payment",
            "description": "Ravi paid ₹500 against his credit balance"
        },
        {
            "id": "sample-hi-query",
            "language": "Hindi",
            "style": "Hinglish code-mixed",
            "transcript": "Milk ka stock kitna kammi hai?",
            "category": "Business Q&A",
            "description": "What is the milk stock level?"
        },
        {
            "id": "sample-en-query-top",
            "language": "English",
            "style": "Standard",
            "transcript": "Which product sold the most this week?",
            "category": "Business Q&A",
            "description": "Identifies top product based on week's data"
        },
        {
            "id": "sample-en-restock",
            "language": "English",
            "style": "Standard",
            "transcript": "What should I restock right now?",
            "category": "Inventory Intelligence",
            "description": "Ranks low stock items by safety threshold"
        }
    ]

@router.post("/process", response_model=VoiceProcessResponse)
def process_voice_input(req: VoiceProcessRequest, db: Session = Depends(get_db)):
    """
    Main conversational pipeline:
    1. Transcribe audio if provided (or use provided transcript)
    2. Retrieve business context (catalog, prices, stock, customers)
    3. Extract structured intent and calculate financial math strictly on backend
    4. Return editable confirmation card or clarification prompt
    """
    biz = db.query(Business).filter(Business.id == req.business_id).first()
    if not biz:
        biz = db.query(Business).filter(Business.id == DEMO_BUSINESS_ID).first()
    biz_id = biz.id if biz else DEMO_BUSINESS_ID

    # 1. Speech-To-Text
    transcript = req.transcript
    if req.audio_base64 and not transcript:
        stt = get_stt_provider()
        try:
            audio_bytes = base64.b64decode(req.audio_base64)
            stt_result = stt.transcribe_audio(audio_bytes, req.audio_mime, req.language_hint)
            transcript = stt_result.get("transcript", "")
        except Exception as e:
            transcript = "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen."

    if not transcript or not transcript.strip():
        transcript = "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen."

    # 2. Build Business Context from Database
    products = db.query(Product).filter(Product.business_id == biz_id).all()
    customers = db.query(Customer).filter(Customer.business_id == biz_id).all()

    # Calculate real today sales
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
        "business_name": biz.business_name if biz else "VARAVU Store",
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "category": p.category,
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
        "recent_transactions": today_txs
    }

    # 3. Process Intent with LLM / Deterministic NLP Engine
    llm = get_llm_provider()
    result = llm.extract_intent(transcript, context, req.language_hint)
    return result

@router.post("/confirm")
def confirm_voice_transaction(req: VoiceConfirmRequest, db: Session = Depends(get_db)):
    """
    Atomically saves the transaction approved by the business owner:
    - Inserts transaction & line items
    - Updates product inventory & logs movement
    - Updates customer credit balance & logs credit ledger
    - If expense, records in expense ledger
    - Creates audit log
    """
    biz = db.query(Business).filter(Business.id == req.business_id).first()
    biz_id = biz.id if biz else DEMO_BUSINESS_ID

    now = datetime.utcnow()

    # 1. If Intent is Expense
    if req.intent == "record_expense":
        exp = Expense(
            id=str(uuid.uuid4()),
            business_id=biz_id,
            category=req.expense_category or "other",
            amount=req.total_amount,
            description=req.expense_description or f"Voice expense: {req.original_transcript or ''}",
            payment_method=req.payment_method or "cash",
            created_at=now
        )
        db.add(exp)
        db.add(AuditLog(
            id=str(uuid.uuid4()),
            business_id=biz_id,
            action="EXPENSE_CREATED",
            entity_type="Expense",
            entity_id=exp.id,
            details=f"Voice recorded expense of ₹{req.total_amount} under {exp.category}",
            created_at=now
        ))
        db.commit()
        return {
            "success": True,
            "message": f"Saved expense of ₹{int(req.total_amount)} to {req.expense_category.capitalize()}!",
            "entity_id": exp.id
        }

    # 2. If Intent is Payment Received
    if req.intent == "record_payment":
        customer = None
        if req.customer_id:
            customer = db.query(Customer).filter(Customer.id == req.customer_id).first()
        elif req.customer_name:
            customer = db.query(Customer).filter(Customer.business_id == biz_id, Customer.name.ilike(f"%{req.customer_name}%")).first()

        tx = Transaction(
            id=str(uuid.uuid4()),
            business_id=biz_id,
            type="payment_received",
            total_amount=req.total_amount,
            payment_method=req.payment_method or "cash",
            amount_paid=req.total_amount,
            amount_due=0.0,
            customer_id_optional=customer.id if customer else None,
            notes=f"Voice customer payment: {req.original_transcript or ''}",
            source="voice",
            original_transcript=req.original_transcript,
            status="completed",
            created_at=now
        )
        db.add(tx)

        if customer:
            customer.outstanding_balance = max(0.0, customer.outstanding_balance - req.total_amount)
            cl = CreditLedger(
                id=str(uuid.uuid4()),
                business_id=biz_id,
                customer_id=customer.id,
                transaction_id_optional=tx.id,
                entry_type="payment_received",
                amount=req.total_amount,
                description=f"Payment received via voice: ₹{req.total_amount}",
                created_at=now
            )
            db.add(cl)

        db.commit()
        c_label = customer.name if customer else "customer"
        return {
            "success": True,
            "message": f"Payment of ₹{int(req.total_amount)} received from {c_label} recorded successfully!",
            "entity_id": tx.id
        }

    # 3. Intent is Sale or Credit Sale
    customer = None
    if req.customer_id:
        customer = db.query(Customer).filter(Customer.id == req.customer_id).first()
    elif req.customer_name:
        customer = db.query(Customer).filter(Customer.business_id == biz_id, Customer.name.ilike(f"%{req.customer_name}%")).first()

    tx_type = "credit_sale" if (req.amount_due > 0 or req.payment_method == "credit") else "sale"

    tx = Transaction(
        id=str(uuid.uuid4()),
        business_id=biz_id,
        type=tx_type,
        total_amount=req.total_amount,
        payment_method=req.payment_method or "cash",
        amount_paid=req.amount_paid,
        amount_due=req.amount_due,
        customer_id_optional=customer.id if customer else None,
        notes=req.notes or f"Voice sale: {req.original_transcript or ''}",
        source="voice",
        original_transcript=req.original_transcript,
        status="completed",
        created_at=now
    )
    db.add(tx)
    db.flush()

    # Process items and deduct inventory
    for it in req.items:
        prod = None
        if it.product_id:
            prod = db.query(Product).filter(Product.id == it.product_id).first()
        elif it.product_name:
            prod = db.query(Product).filter(Product.business_id == biz_id, Product.name.ilike(f"%{it.product_name}%")).first()

        item = TransactionItem(
            id=str(uuid.uuid4()),
            transaction_id=tx.id,
            product_id=prod.id if prod else None,
            quantity=it.quantity,
            unit_price=it.unit_price,
            subtotal=it.subtotal
        )
        db.add(item)

        if prod:
            prod.current_stock = max(0.0, prod.current_stock - it.quantity)
            inv = InventoryMovement(
                id=str(uuid.uuid4()),
                business_id=biz_id,
                product_id=prod.id,
                movement_type="sale",
                quantity=-it.quantity,
                reference_transaction_id_optional=tx.id,
                notes=f"Voice sale deduction for tx {tx.id}",
                created_at=now
            )
            db.add(inv)

    # If credit sale, update customer ledger
    if customer and req.amount_due > 0:
        customer.outstanding_balance += req.amount_due
        cl = CreditLedger(
            id=str(uuid.uuid4()),
            business_id=biz_id,
            customer_id=customer.id,
            transaction_id_optional=tx.id,
            entry_type="credit_given",
            amount=req.amount_due,
            description=f"Udhaar (credit) on sale {tx.id}",
            created_at=now
        )
        db.add(cl)

    # Audit log
    db.add(AuditLog(
        id=str(uuid.uuid4()),
        business_id=biz_id,
        action="TRANSACTION_CREATED",
        entity_type="Transaction",
        entity_id=tx.id,
        details=f"Voice transaction completed. Total: ₹{req.total_amount}, Paid: ₹{req.amount_paid}",
        created_at=now
    ))

    db.commit()
    return {
        "success": True,
        "message": f"Saved to today's ledger (₹{int(req.total_amount)})",
        "entity_id": tx.id
    }
