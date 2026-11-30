import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Business, Product, Customer, Transaction, Expense
from schemas import BusinessUpdate, BusinessOut
from seed_data import DEMO_BUSINESS_ID, seed_database
from ai.stt_provider import get_stt_provider
from ai.llm_provider import get_llm_provider

router = APIRouter(prefix="/api/settings", tags=["Settings & Profile"])

@router.get("")
def get_settings(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.id == business_id).first()
    if not biz:
        biz = seed_database(db)

    stt = get_stt_provider()
    llm = get_llm_provider()

    return {
        "business": {
            "id": biz.id,
            "business_name": biz.business_name,
            "business_type": biz.business_type,
            "owner_name": biz.owner_name,
            "preferred_language": biz.preferred_language,
            "currency": biz.currency,
            "created_at": biz.created_at
        },
        "supported_languages": [
            {
                "id": "ta",
                "label": "Tamil",
                "native_label": "தமிழ்",
                "description": "Supports formal Tamil, natural code-mixed Tanglish, and Roman-script typing"
            },
            {
                "id": "hi",
                "label": "Hindi",
                "native_label": "हिन्दी",
                "description": "Supports formal Hindi, natural code-mixed Hinglish, and Roman-script typing"
            },
            {
                "id": "en",
                "label": "English",
                "native_label": "English",
                "description": "Standard Indian English business vocabulary"
            }
        ],
        "api_status": {
            "stt_provider": stt.get_provider_status(),
            "llm_provider": llm.get_provider_status(),
            "demo_mode": not bool(os.getenv("OPENAI_API_KEY")),
            "demo_message": "AI service not configured – Demo Mode is active with high-precision offline vernacular engine." if not os.getenv("OPENAI_API_KEY") else "AI service connected to OpenAI API."
        }
    }

@router.put("", response_model=BusinessOut)
def update_settings(data: BusinessUpdate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.id == business_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found")

    for field, val in data.dict(exclude_unset=True).items():
        setattr(biz, field, val)

    db.commit()
    db.refresh(biz)
    return biz

@router.post("/reset-demo")
def reset_demo_data(db: Session = Depends(get_db)):
    """Resets all transactions, products, and customer balances back to default demo state."""
    biz = seed_database(db, force_reset=True)
    return {
        "success": True,
        "message": "Demo business data reset to initial clean state successfully!",
        "business_id": biz.id
    }

@router.get("/export")
def export_business_data(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.id == business_id).first()
    products = db.query(Product).filter(Product.business_id == business_id).all()
    customers = db.query(Customer).filter(Customer.business_id == business_id).all()
    transactions = db.query(Transaction).filter(Transaction.business_id == business_id).all()
    expenses = db.query(Expense).filter(Expense.business_id == business_id).all()

    return {
        "business": {
            "name": biz.business_name if biz else "",
            "owner": biz.owner_name if biz else "",
            "export_timestamp": str(biz.created_at) if biz else ""
        },
        "products_count": len(products),
        "customers_count": len(customers),
        "transactions_count": len(transactions),
        "expenses_count": len(expenses),
        "data": {
            "products": [{"name": p.name, "price": p.selling_price, "stock": p.current_stock, "unit": p.unit} for p in products],
            "customers": [{"name": c.name, "debt": c.outstanding_balance, "phone": c.phone_optional} for c in customers],
            "transactions": [{"id": t.id, "amount": t.total_amount, "type": t.type, "source": t.source, "date": str(t.created_at)} for t in transactions],
            "expenses": [{"amount": e.amount, "category": e.category, "description": e.description, "date": str(e.created_at)} for e in expenses]
        }
    }
