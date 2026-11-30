import uuid
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Product, InventoryMovement, Expense, AuditLog
from schemas import ProductCreate, ProductUpdate, ProductOut, ProductRestock, InventoryMovementOut
from seed_data import DEMO_BUSINESS_ID

router = APIRouter(prefix="/api/inventory", tags=["Inventory Management"])

@router.get("", response_model=List[ProductOut])
def list_inventory(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    products = db.query(Product).filter(Product.business_id == business_id).order_by(Product.name.asc()).all()
    result = []
    for p in products:
        p_dict = {
            "id": p.id,
            "business_id": p.business_id,
            "name": p.name,
            "category": p.category,
            "selling_price": p.selling_price,
            "purchase_price": p.purchase_price,
            "current_stock": p.current_stock,
            "low_stock_threshold": p.low_stock_threshold,
            "unit": p.unit,
            "created_at": p.created_at,
            "is_low_stock": p.current_stock <= p.low_stock_threshold
        }
        result.append(ProductOut(**p_dict))
    return result

@router.post("", response_model=ProductOut)
def add_product(data: ProductCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    prod = Product(
        id=str(uuid.uuid4()),
        business_id=business_id,
        name=data.name,
        category=data.category,
        selling_price=data.selling_price,
        purchase_price=data.purchase_price,
        current_stock=data.current_stock,
        low_stock_threshold=data.low_stock_threshold,
        unit=data.unit,
        created_at=now
    )
    db.add(prod)
    if data.current_stock > 0:
        db.add(InventoryMovement(
            id=str(uuid.uuid4()),
            business_id=business_id,
            product_id=prod.id,
            movement_type="initial_stock",
            quantity=data.current_stock,
            notes="Initial stock entry",
            created_at=now
        ))
    db.commit()
    db.refresh(prod)
    return ProductOut(
        id=prod.id,
        business_id=prod.business_id,
        name=prod.name,
        category=prod.category,
        selling_price=prod.selling_price,
        purchase_price=prod.purchase_price,
        current_stock=prod.current_stock,
        low_stock_threshold=prod.low_stock_threshold,
        unit=prod.unit,
        created_at=prod.created_at,
        is_low_stock=prod.current_stock <= prod.low_stock_threshold
    )

@router.put("/{prod_id}", response_model=ProductOut)
def update_product(prod_id: str, data: ProductUpdate, db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == prod_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")

    for field, val in data.dict(exclude_unset=True).items():
        setattr(prod, field, val)

    db.commit()
    db.refresh(prod)
    return ProductOut(
        id=prod.id,
        business_id=prod.business_id,
        name=prod.name,
        category=prod.category,
        selling_price=prod.selling_price,
        purchase_price=prod.purchase_price,
        current_stock=prod.current_stock,
        low_stock_threshold=prod.low_stock_threshold,
        unit=prod.unit,
        created_at=prod.created_at,
        is_low_stock=prod.current_stock <= prod.low_stock_threshold
    )

@router.post("/{prod_id}/restock")
def restock_product(prod_id: str, data: ProductRestock, db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == prod_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")

    now = datetime.utcnow()
    prod.current_stock += data.quantity
    if data.purchase_price is not None:
        prod.purchase_price = data.purchase_price

    # Add movement
    db.add(InventoryMovement(
        id=str(uuid.uuid4()),
        business_id=prod.business_id,
        product_id=prod.id,
        movement_type="restock",
        quantity=data.quantity,
        notes=data.notes or f"Restocked {data.quantity} {prod.unit}",
        created_at=now
    ))

    # Record expense for stock purchase if price given
    if data.purchase_price and data.purchase_price > 0:
        cost = data.quantity * data.purchase_price
        db.add(Expense(
            id=str(uuid.uuid4()),
            business_id=prod.business_id,
            category="stock_purchase",
            amount=cost,
            description=f"Restock purchase: {data.quantity} {prod.unit} of {prod.name}",
            payment_method="cash",
            created_at=now
        ))

    db.add(AuditLog(
        id=str(uuid.uuid4()),
        business_id=prod.business_id,
        action="INVENTORY_RESTOCKED",
        entity_type="Product",
        entity_id=prod.id,
        details=f"Restocked {data.quantity} {prod.unit}. New balance: {prod.current_stock}",
        created_at=now
    ))

    db.commit()
    return {
        "success": True,
        "message": f"Successfully restocked {data.quantity} {prod.unit} of {prod.name}. Current stock: {prod.current_stock} {prod.unit}."
    }

@router.get("/{prod_id}/movements", response_model=List[InventoryMovementOut])
def get_product_movements(prod_id: str, db: Session = Depends(get_db)):
    movements = db.query(InventoryMovement).filter(InventoryMovement.product_id == prod_id).order_by(InventoryMovement.created_at.desc()).limit(30).all()
    result = []
    for m in movements:
        result.append(InventoryMovementOut(
            id=m.id,
            business_id=m.business_id,
            product_id=m.product_id,
            product_name=m.product.name if m.product else None,
            movement_type=m.movement_type,
            quantity=m.quantity,
            reference_transaction_id_optional=m.reference_transaction_id_optional,
            notes=m.notes,
            created_at=m.created_at
        ))
    return result
