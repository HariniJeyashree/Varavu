import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Business, Product
from schemas import BusinessCreate, BusinessOut
from seed_data import DEMO_BUSINESS_ID, seed_database

router = APIRouter(prefix="/api/auth", tags=["Auth & Onboarding"])

@router.post("/demo-login", response_model=BusinessOut)
def demo_login(db: Session = Depends(get_db)):
    """Log in to the realistic pre-configured Demo shop."""
    biz = db.query(Business).filter(Business.id == DEMO_BUSINESS_ID).first()
    if not biz:
        biz = seed_database(db)
    return biz

@router.post("/onboarding", response_model=BusinessOut)
def onboarding(data: BusinessCreate, db: Session = Depends(get_db)):
    """Configure a new business during onboarding."""
    biz_id = str(uuid.uuid4())
    biz = Business(
        id=biz_id,
        business_name=data.business_name,
        business_type=data.business_type,
        owner_name=data.owner_name,
        preferred_language=data.preferred_language,
        currency=data.currency or "INR"
    )
    db.add(biz)
    db.flush()

    # Pre-populate basic starter products based on business type
    if "tea" in data.business_type.lower():
        starters = [
            ("Tea", "Beverages", 10.0, 4.0, 100.0, 20.0, "cup"),
            ("Coffee", "Beverages", 15.0, 6.0, 80.0, 15.0, "cup"),
            ("Milk", "Dairy", 30.0, 24.0, 10.0, 5.0, "litre"),
            ("Biscuits", "Snacks", 10.0, 7.0, 40.0, 10.0, "packet"),
        ]
    else:
        starters = [
            ("Rice", "Grains", 60.0, 48.0, 50.0, 15.0, "kg"),
            ("Sugar", "Grocery", 45.0, 36.0, 40.0, 10.0, "kg"),
            ("Cooking Oil", "Grocery", 150.0, 125.0, 20.0, 5.0, "litre"),
            ("Bread", "Bakery", 40.0, 30.0, 15.0, 5.0, "packet"),
        ]

    for name, cat, sp, pp, stk, th, unit in starters:
        prod = Product(
            id=str(uuid.uuid4()),
            business_id=biz.id,
            name=name,
            category=cat,
            selling_price=sp,
            purchase_price=pp,
            current_stock=stk,
            low_stock_threshold=th,
            unit=unit
        )
        db.add(prod)

    db.commit()
    db.refresh(biz)
    return biz

@router.get("/current", response_model=BusinessOut)
def get_current_business(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    biz = db.query(Business).filter(Business.id == business_id).first()
    if not biz:
        biz = seed_database(db)
    return biz
