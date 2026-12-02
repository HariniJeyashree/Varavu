import os
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ai.llm_provider import get_llm_provider
from ai.stt_provider import get_stt_provider
from database import get_db
from models import Business, Customer, Expense, Product, Transaction
from schemas import BusinessOut, BusinessUpdate
from seed_data import DEMO_BUSINESS_ID, seed_database
from services import BaseService, deep_serialize

router = APIRouter(prefix="/api/settings", tags=["Settings & Profile"])


@router.get("")
def get_settings(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = BaseService(db, business_id).ensure_business()
    has_openai = bool(os.getenv("OPENAI_API_KEY"))
    return {
        "business": {
            "id": biz.id, "business_name": biz.business_name, "business_type": biz.business_type,
            "owner_name": biz.owner_name, "preferred_language": biz.preferred_language,
            "currency": biz.currency, "created_at": biz.created_at,
        },
        "supported_languages": [
            {"id": "ta", "label": "Tamil", "native_label": "தமிழ்",
             "description": "Supports formal Tamil, natural code-mixed Tanglish, and Roman-script typing"},
            {"id": "hi", "label": "Hindi", "native_label": "हिन्दी",
             "description": "Supports formal Hindi, natural code-mixed Hinglish, and Roman-script typing"},
            {"id": "en", "label": "English", "native_label": "English",
             "description": "Standard Indian English business vocabulary"},
        ],
        "api_status": {
            "stt_provider": get_stt_provider().get_provider_status(),
            "llm_provider": get_llm_provider().get_provider_status(),
            "demo_mode": not has_openai,
            "demo_message": (
                "AI service connected to OpenAI API."
                if has_openai
                else "AI service not configured – Demo Mode is active with high-precision offline vernacular engine."
            ),
        },
    }


@router.put("", response_model=BusinessOut)
def update_settings(data: BusinessUpdate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = BaseService(db).get_or_404(Business, business_id, "Business")
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(biz, field, val)
    db.commit()
    db.refresh(biz)
    return biz


@router.post("/reset-demo")
def reset_demo_data(db: Session = Depends(get_db)):
    biz = seed_database(db, force_reset=True)
    return {"success": True, "message": "Demo business data reset to initial clean state successfully!", "business_id": biz.id}


@router.get("/export")
def export_business_data(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.id == business_id).first()
    products = db.query(Product).filter(Product.business_id == business_id).all()
    customers = db.query(Customer).filter(Customer.business_id == business_id).all()
    transactions = db.query(Transaction).filter(Transaction.business_id == business_id).all()
    expenses = db.query(Expense).filter(Expense.business_id == business_id).all()

    return deep_serialize({
        "business": {
            "name": biz.business_name if biz else "",
            "owner": biz.owner_name if biz else "",
            "export_timestamp": biz.created_at if biz else "",
        },
        "products_count": len(products),
        "customers_count": len(customers),
        "transactions_count": len(transactions),
        "expenses_count": len(expenses),
        "data": {
            "products": [{"name": p.name, "price": p.selling_price, "stock": p.current_stock, "unit": p.unit} for p in products],
            "customers": [{"name": c.name, "debt": c.outstanding_balance, "phone": c.phone_optional} for c in customers],
            "transactions": [{"id": t.id, "amount": t.total_amount, "type": t.type, "source": t.source, "date": t.created_at} for t in transactions],
            "expenses": [{"amount": e.amount, "category": e.category, "description": e.description, "date": e.created_at} for e in expenses],
        },
    })
