from typing import List, Optional, Any
from datetime import datetime
from pydantic import BaseModel, Field

# --- Business Schemas ---
class BusinessBase(BaseModel):
    business_name: str
    business_type: str = "Tea Stall & Kirana"
    owner_name: str
    preferred_language: str = "Tamil"  # Options: Tamil (Tanglish), Hindi (Hinglish), English
    currency: str = "INR"

class BusinessCreate(BusinessBase):
    pass

class BusinessUpdate(BaseModel):
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    owner_name: Optional[str] = None
    preferred_language: Optional[str] = None
    currency: Optional[str] = None

class BusinessOut(BusinessBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Product Schemas ---
class ProductBase(BaseModel):
    name: str
    category: str = "General"
    selling_price: float = Field(ge=0)
    purchase_price: float = Field(ge=0, default=0.0)
    current_stock: float = Field(ge=0, default=0.0)
    low_stock_threshold: float = Field(ge=0, default=5.0)
    unit: str = "piece"

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    selling_price: Optional[float] = None
    purchase_price: Optional[float] = None
    current_stock: Optional[float] = None
    low_stock_threshold: Optional[float] = None
    unit: Optional[str] = None

class ProductRestock(BaseModel):
    quantity: float = Field(gt=0)
    purchase_price: Optional[float] = None
    notes: Optional[str] = None

class ProductOut(ProductBase):
    id: str
    business_id: str
    created_at: datetime
    is_low_stock: bool = False

    class Config:
        from_attributes = True


# --- Customer Schemas ---
class CustomerBase(BaseModel):
    name: str
    phone_optional: Optional[str] = None
    outstanding_balance: float = 0.0

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone_optional: Optional[str] = None
    outstanding_balance: Optional[float] = None

class CustomerOut(CustomerBase):
    id: str
    business_id: str
    created_at: datetime

    class Config:
        from_attributes = True

class CustomerPaymentRecord(BaseModel):
    amount: float = Field(gt=0)
    payment_method: str = "cash"  # "cash", "upi", "other"
    notes: Optional[str] = None


# --- Transaction Item Schemas ---
class TransactionItemBase(BaseModel):
    product_id: Optional[str] = None
    product_name: Optional[str] = None
    quantity: float = Field(gt=0, default=1.0)
    unit_price: float = Field(ge=0, default=0.0)
    subtotal: float = Field(ge=0, default=0.0)

class TransactionItemCreate(TransactionItemBase):
    pass

class TransactionItemOut(TransactionItemBase):
    id: str
    transaction_id: str

    class Config:
        from_attributes = True


# --- Transaction Schemas ---
class TransactionBase(BaseModel):
    type: str  # "sale", "credit_sale", "payment_received"
    total_amount: float = Field(ge=0)
    payment_method: str = "cash"
    amount_paid: float = 0.0
    amount_due: float = 0.0
    customer_id_optional: Optional[str] = None
    notes: Optional[str] = None
    source: str = "voice"  # "voice", "manual", "demo"
    original_transcript: Optional[str] = None

class TransactionCreate(TransactionBase):
    items: List[TransactionItemCreate] = []

class TransactionOut(TransactionBase):
    id: str
    business_id: str
    status: str
    created_at: datetime
    customer_name: Optional[str] = None
    items: List[TransactionItemOut] = []

    class Config:
        from_attributes = True


# --- Expense Schemas ---
class ExpenseBase(BaseModel):
    category: str = "other"
    amount: float = Field(gt=0)
    description: Optional[str] = None
    payment_method: str = "cash"

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseOut(ExpenseBase):
    id: str
    business_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Credit Ledger Schemas ---
class CreditLedgerOut(BaseModel):
    id: str
    business_id: str
    customer_id: str
    customer_name: Optional[str] = None
    transaction_id_optional: Optional[str] = None
    entry_type: str
    amount: float
    description: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Inventory Movement Schemas ---
class InventoryMovementOut(BaseModel):
    id: str
    business_id: str
    product_id: str
    product_name: Optional[str] = None
    movement_type: str
    quantity: float
    reference_transaction_id_optional: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Audit Log Schemas ---
class AuditLogOut(BaseModel):
    id: str
    business_id: str
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Voice Assistant Schemas ---
class ExtractedItem(BaseModel):
    product_name: str
    product_id: Optional[str] = None
    quantity: float = 1.0
    unit_price: float = 0.0
    subtotal: float = 0.0
    unit: str = "item"
    matched: bool = False
    confidence: float = 1.0

class VoiceProcessRequest(BaseModel):
    business_id: str
    transcript: Optional[str] = None
    audio_base64: Optional[str] = None
    audio_mime: Optional[str] = None
    language_hint: Optional[str] = "ta"  # "ta" (Tamil/Tanglish), "hi" (Hindi/Hinglish), "en" (English)
    simulation_id: Optional[str] = None

class VoiceProcessResponse(BaseModel):
    intent: str  # "record_sale", "record_expense", "record_credit", "record_payment", "query_business", "query_stock", "unknown"
    language: str
    speech_style: str = "code_mixed"
    original_transcript: str
    normalized_interpretation: str
    assistant_message: str
    items: List[ExtractedItem] = []
    total_amount: float = 0.0
    amount_received: Optional[float] = None
    amount_due: Optional[float] = None
    payment_method: Optional[str] = "cash"
    customer_name: Optional[str] = None
    customer_id: Optional[str] = None
    expense_category: Optional[str] = None
    requires_clarification: bool = False
    clarification_prompt: Optional[str] = None
    clarification_options: Optional[List[str]] = None
    requires_confirmation: bool = True
    confidence: float = 0.95
    missing_fields: List[str] = []
    warnings: List[str] = []
    query_answer: Optional[dict] = None

class VoiceConfirmRequest(BaseModel):
    business_id: str
    intent: str
    items: List[ExtractedItem] = []
    total_amount: float
    amount_paid: float = 0.0
    amount_due: float = 0.0
    payment_method: str = "cash"
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    notes: Optional[str] = None
    original_transcript: Optional[str] = None
    expense_category: Optional[str] = None
    expense_amount: Optional[float] = None
    expense_description: Optional[str] = None


# --- Dashboard and Analytics Schemas ---
class DaySales(BaseModel):
    day: str
    date: str
    amount: float
    order_count: int

class TopProduct(BaseModel):
    product_id: str
    product_name: str
    quantity_sold: float
    revenue: float
    unit: str

class SlowMovingProduct(BaseModel):
    product_id: str
    product_name: str
    current_stock: float
    days_without_sale: int

class DashboardSummaryResponse(BaseModel):
    business_name: str
    owner_name: str
    today_sales: float
    today_expenses: float
    estimated_profit: float
    cash_received: float
    pending_credit: float
    total_products: int
    low_stock_count: int
    today_orders_count: int
    sales_growth_pct: float
    recent_transactions: List[TransactionOut]
    weekly_sales: List[DaySales]
    top_products: List[TopProduct]
    ai_insight: str
    pending_actions: List[str]
    ai_status: str  # "demo_mode" or "connected"

class BusinessQueryRequest(BaseModel):
    business_id: str
    question: str
    language_hint: Optional[str] = "en"

class BusinessQueryResponse(BaseModel):
    question: str
    answer: str
    period: Optional[str] = None
    metric: Optional[str] = None
    value: Optional[Any] = None
    explanation: str
    supporting_data: Optional[dict] = None
