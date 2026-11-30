import uuid
from datetime import datetime
from sqlalchemy import (
    Column,
    String,
    Float,
    DateTime,
    ForeignKey,
    Text,
    Index
)
from sqlalchemy.orm import relationship
from database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Business(Base):
    __tablename__ = "businesses"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_name = Column(String(150), nullable=False)
    business_type = Column(String(100), default="Tea Stall & Kirana")
    owner_name = Column(String(150), nullable=False)
    preferred_language = Column(String(50), default="Tamil")  # Tamil (Tanglish), Hindi (Hinglish), English
    currency = Column(String(10), default="INR")
    created_at = Column(DateTime, default=datetime.utcnow)

    products = relationship("Product", back_populates="business", cascade="all, delete-orphan")
    customers = relationship("Customer", back_populates="business", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="business", cascade="all, delete-orphan")
    expenses = relationship("Expense", back_populates="business", cascade="all, delete-orphan")
    credit_ledgers = relationship("CreditLedger", back_populates="business", cascade="all, delete-orphan")
    inventory_movements = relationship("InventoryMovement", back_populates="business", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="business", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    category = Column(String(100), default="General")
    selling_price = Column(Float, nullable=False, default=0.0)
    purchase_price = Column(Float, nullable=False, default=0.0)
    current_stock = Column(Float, nullable=False, default=0.0)
    low_stock_threshold = Column(Float, nullable=False, default=5.0)
    unit = Column(String(50), default="piece")
    created_at = Column(DateTime, default=datetime.utcnow)

    business = relationship("Business", back_populates="products")
    transaction_items = relationship("TransactionItem", back_populates="product")
    inventory_movements = relationship("InventoryMovement", back_populates="product")


class Customer(Base):
    __tablename__ = "customers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    phone_optional = Column(String(50), nullable=True)
    outstanding_balance = Column(Float, default=0.0)  # Amount customer owes the shop
    created_at = Column(DateTime, default=datetime.utcnow)

    business = relationship("Business", back_populates="customers")
    transactions = relationship("Transaction", back_populates="customer")
    credit_ledgers = relationship("CreditLedger", back_populates="customer")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(50), nullable=False)  # "sale", "credit_sale", "payment_received"
    total_amount = Column(Float, nullable=False, default=0.0)
    payment_method = Column(String(50), default="cash")  # "cash", "upi", "credit", "mixed"
    amount_paid = Column(Float, default=0.0)
    amount_due = Column(Float, default=0.0)
    customer_id_optional = Column(String(36), ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)
    source = Column(String(50), default="voice")  # "voice", "manual", "demo"
    original_transcript = Column(Text, nullable=True)
    status = Column(String(50), default="completed")  # "completed", "reversed"
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    business = relationship("Business", back_populates="transactions")
    customer = relationship("Customer", back_populates="transactions")
    items = relationship("TransactionItem", back_populates="transaction", cascade="all, delete-orphan")


class TransactionItem(Base):
    __tablename__ = "transaction_items"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    transaction_id = Column(String(36), ForeignKey("transactions.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(String(36), ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    quantity = Column(Float, nullable=False, default=1.0)
    unit_price = Column(Float, nullable=False, default=0.0)
    subtotal = Column(Float, nullable=False, default=0.0)

    transaction = relationship("Transaction", back_populates="items")
    product = relationship("Product", back_populates="transaction_items")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(100), default="other")  # "stock_purchase", "rent", "electricity", "transport", "staff", "maintenance", "other"
    amount = Column(Float, nullable=False, default=0.0)
    description = Column(Text, nullable=True)
    payment_method = Column(String(50), default="cash")  # "cash", "upi", "other"
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    business = relationship("Business", back_populates="expenses")


class CreditLedger(Base):
    __tablename__ = "credit_ledgers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    customer_id = Column(String(36), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    transaction_id_optional = Column(String(36), ForeignKey("transactions.id", ondelete="SET NULL"), nullable=True)
    entry_type = Column(String(50), nullable=False)  # "credit_given", "payment_received"
    amount = Column(Float, nullable=False, default=0.0)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    business = relationship("Business", back_populates="credit_ledgers")
    customer = relationship("Customer", back_populates="credit_ledgers")


class InventoryMovement(Base):
    __tablename__ = "inventory_movements"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(String(36), ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    movement_type = Column(String(50), nullable=False)  # "sale", "restock", "adjustment", "reversal"
    quantity = Column(Float, nullable=False)  # negative for deduction, positive for addition
    reference_transaction_id_optional = Column(String(36), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    business = relationship("Business", back_populates="inventory_movements")
    product = relationship("Product", back_populates="inventory_movements")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    business_id = Column(String(36), ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(String(36), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    business = relationship("Business", back_populates="audit_logs")
