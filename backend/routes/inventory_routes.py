import uuid
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Expense, InventoryMovement, Product
from schemas import InventoryMovementOut, ProductCreate, ProductOut, ProductRestock, ProductUpdate
from seed_data import DEMO_BUSINESS_ID
from services import BaseService

router = APIRouter(prefix="/api/inventory", tags=["Inventory Management"])


@router.get("", response_model=List[ProductOut])
def list_inventory(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    products = db.query(Product).filter(Product.business_id == business_id).order_by(Product.name.asc()).all()
    return [ProductOut(**BaseService.serialize_product(p)) for p in products]


@router.post("", response_model=ProductOut)
def add_product(data: ProductCreate, business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    svc = BaseService(db, business_id)
    now = svc.now()
    prod = Product(id=str(uuid.uuid4()), business_id=business_id, created_at=now, **data.model_dump())
    db.add(prod)
    if data.current_stock > 0:
        db.add(InventoryMovement(
            id=str(uuid.uuid4()), business_id=business_id, product_id=prod.id,
            movement_type="initial_stock", quantity=data.current_stock,
            notes="Initial stock entry", created_at=now,
        ))
    db.commit()
    db.refresh(prod)
    return ProductOut(**svc.serialize_product(prod))


@router.put("/{prod_id}", response_model=ProductOut)
def update_product(prod_id: str, data: ProductUpdate, db: Session = Depends(get_db)):
    svc = BaseService(db)
    prod = svc.get_or_404(Product, prod_id, "Product")
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(prod, field, val)
    db.commit()
    db.refresh(prod)
    return ProductOut(**svc.serialize_product(prod))


@router.post("/{prod_id}/restock")
def restock_product(prod_id: str, data: ProductRestock, db: Session = Depends(get_db)):
    svc = BaseService(db)
    prod = svc.get_or_404(Product, prod_id, "Product")
    svc.business_id = prod.business_id
    now = svc.now()
    prod.current_stock += data.quantity
    if data.purchase_price is not None:
        prod.purchase_price = data.purchase_price

    db.add(InventoryMovement(
        id=str(uuid.uuid4()), business_id=prod.business_id, product_id=prod.id,
        movement_type="restock", quantity=data.quantity,
        notes=data.notes or f"Restocked {data.quantity} {prod.unit}", created_at=now,
    ))
    if data.purchase_price and data.purchase_price > 0:
        db.add(Expense(
            id=str(uuid.uuid4()), business_id=prod.business_id, category="stock_purchase",
            amount=data.quantity * data.purchase_price,
            description=f"Restock purchase: {data.quantity} {prod.unit} of {prod.name}",
            payment_method="cash", created_at=now,
        ))
    svc.log_audit("INVENTORY_RESTOCKED", "Product", prod.id, f"Restocked {data.quantity} {prod.unit}. New balance: {prod.current_stock}")
    db.commit()
    return {
        "success": True,
        "message": f"Successfully restocked {data.quantity} {prod.unit} of {prod.name}. Current stock: {prod.current_stock} {prod.unit}.",
    }


@router.get("/{prod_id}/movements", response_model=List[InventoryMovementOut])
def get_product_movements(prod_id: str, db: Session = Depends(get_db)):
    movements = (
        db.query(InventoryMovement)
        .filter(InventoryMovement.product_id == prod_id)
        .order_by(InventoryMovement.created_at.desc())
        .limit(30)
        .all()
    )
    return [
        InventoryMovementOut(
            id=m.id, business_id=m.business_id, product_id=m.product_id,
            product_name=m.product.name if m.product else None,
            movement_type=m.movement_type, quantity=m.quantity,
            reference_transaction_id_optional=m.reference_transaction_id_optional,
            notes=m.notes, created_at=m.created_at,
        )
        for m in movements
    ]
