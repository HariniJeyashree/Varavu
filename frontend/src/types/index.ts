export interface Business {
  id: string;
  business_name: string;
  business_type: string;
  owner_name: string;
  preferred_language: string;
  currency: string;
  created_at: string;
}

export interface Product {
  id: string;
  business_id: string;
  name: string;
  category: string;
  selling_price: number;
  purchase_price: number;
  current_stock: number;
  low_stock_threshold: number;
  unit: string;
  created_at: string;
  is_low_stock?: boolean;
}

export interface Customer {
  id: string;
  business_id: string;
  name: string;
  phone_optional?: string;
  outstanding_balance: number;
  created_at: string;
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  product_id?: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  business_id: string;
  type: string;
  total_amount: number;
  payment_method: string;
  amount_paid: number;
  amount_due: number;
  customer_id_optional?: string;
  customer_name?: string;
  notes?: string;
  source: string;
  original_transcript?: string;
  status: string;
  created_at: string;
  items: TransactionItem[];
}

export interface Expense {
  id: string;
  business_id: string;
  category: string;
  amount: number;
  description?: string;
  payment_method: string;
  created_at: string;
}

export interface DaySales {
  day: string;
  date: string;
  amount: number;
  order_count: number;
}

export interface TopProduct {
  product_id: string;
  product_name: string;
  quantity_sold: number;
  revenue: number;
  unit: string;
}

export interface DashboardSummary {
  business_name: string;
  owner_name: string;
  today_sales: number;
  today_expenses: number;
  estimated_profit: number;
  cash_received: number;
  pending_credit: number;
  total_products: number;
  low_stock_count: number;
  today_orders_count: number;
  sales_growth_pct: number;
  recent_transactions: Transaction[];
  weekly_sales: DaySales[];
  top_products: TopProduct[];
  ai_insight: string;
  pending_actions: string[];
  ai_status: string;
}

export interface ExtractedItem {
  product_name: string;
  product_id?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  unit: string;
  matched: boolean;
  confidence: number;
}

export interface VoiceProcessResponse {
  intent: string;
  language: string;
  speech_style: string;
  original_transcript: string;
  normalized_interpretation: string;
  assistant_message: string;
  items: ExtractedItem[];
  total_amount: number;
  amount_received?: number;
  amount_due?: number;
  payment_method?: string;
  customer_name?: string;
  customer_id?: string;
  expense_category?: string;
  requires_clarification: boolean;
  clarification_prompt?: string;
  clarification_options?: string[];
  requires_confirmation: boolean;
  confidence: number;
  missing_fields: string[];
  warnings: string[];
  query_answer?: any;
}

export interface SmartAlert {
  id: string;
  type: 'warning' | 'info' | 'notice' | 'success';
  category: string;
  title: string;
  what_happened: string;
  why_it_matters: string;
  suggested_action: string;
  action_label: string;
  action_link: string;
  timestamp: string;
}
