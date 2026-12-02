import {
  Business, Customer, DashboardSummary, Expense, Product, SmartAlert, Transaction, VoiceProcessResponse
} from '../types';
import { extractErrorMessage } from '../utils/helpers';

const API_BASE = '/api';
const BIZ_STORAGE_KEY = 'varavu_business_id';
export const DEFAULT_BUSINESS_ID = 'demo-biz-varavu-001';

class ApiClient {
  private businessId: string;

  constructor() {
    this.businessId =
      (typeof window !== 'undefined' && localStorage.getItem(BIZ_STORAGE_KEY)) || DEFAULT_BUSINESS_ID;
  }

  getBusinessId(): string {
    return this.businessId;
  }

  setBusinessId(id: string): void {
    this.businessId = id || DEFAULT_BUSINESS_ID;
    if (typeof window !== 'undefined') {
      localStorage.setItem(BIZ_STORAGE_KEY, this.businessId);
    }
  }

  private async request<T>(
    path: string,
    opts: {
      method?: string;
      body?: unknown;
      params?: Record<string, string | undefined>;
      withBusinessId?: boolean;
      fallbackError?: string;
    } = {}
  ): Promise<T> {
    const { method = 'GET', body, params = {}, withBusinessId = true, fallbackError = 'Request failed' } = opts;
    const search = new URLSearchParams();
    if (withBusinessId) search.set('business_id', this.businessId);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') search.set(k, v);
    });
    const qs = search.toString();
    const url = `${API_BASE}${path}${qs ? `?${qs}` : ''}`;

    const res = await fetch(url, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const payload = await res.json().catch(() => null);
      throw new Error(extractErrorMessage(payload, fallbackError));
    }
    return res.json();
  }

  // Auth & Onboarding
  demoLogin = () =>
    this.request<Business>('/auth/demo-login', { method: 'POST', withBusinessId: false, fallbackError: 'Failed to load demo business' });

  onboard = (data: { business_name: string; business_type: string; owner_name: string; preferred_language: string }) =>
    this.request<Business>('/auth/onboarding', { method: 'POST', body: data, withBusinessId: false, fallbackError: 'Failed to onboard' });

  getCurrentBusiness = () =>
    this.request<Business>('/auth/current', { fallbackError: 'Failed to fetch current business' });

  // Dashboard
  getDashboardSummary = () =>
    this.request<DashboardSummary>('/dashboard/summary', { fallbackError: 'Failed to fetch dashboard summary' });

  // Voice Assistant
  processVoice = (data: { transcript?: string; audio_base64?: string; audio_mime?: string; language_hint?: string; business_id: string }) =>
    this.request<VoiceProcessResponse>('/voice/process', { method: 'POST', body: data, withBusinessId: false, fallbackError: 'Failed to process voice instruction' });

  confirmVoice = (data: Record<string, unknown>) =>
    this.request<{ success: boolean; message: string; entity_id?: string }>('/voice/confirm', { method: 'POST', body: data, withBusinessId: false, fallbackError: 'Failed to confirm transaction' });

  getVoiceSamples = () =>
    this.request<any[]>('/voice/samples', { withBusinessId: false, fallbackError: 'Failed to fetch voice samples' });

  // Transactions
  getTransactions = (filterPeriod = 'Today', search?: string) =>
    this.request<Transaction[]>('/transactions', { params: { filter_period: filterPeriod, search }, fallbackError: 'Failed to fetch transactions' });

  createTransaction = (data: Record<string, unknown>) =>
    this.request<Transaction>('/transactions', { method: 'POST', body: data, fallbackError: 'Failed to create transaction' });

  reverseTransaction = (txId: string) =>
    this.request<any>(`/transactions/${txId}/reverse`, { method: 'POST', withBusinessId: false, fallbackError: 'Failed to reverse transaction' });

  // Inventory
  getInventory = () =>
    this.request<Product[]>('/inventory', { fallbackError: 'Failed to fetch inventory' });

  addProduct = (data: Record<string, unknown>) =>
    this.request<Product>('/inventory', { method: 'POST', body: data, fallbackError: 'Failed to add product' });

  updateProduct = (id: string, data: Record<string, unknown>) =>
    this.request<Product>(`/inventory/${id}`, { method: 'PUT', body: data, withBusinessId: false, fallbackError: 'Failed to update product' });

  restockProduct = (id: string, data: { quantity: number; purchase_price?: number; notes?: string }) =>
    this.request<any>(`/inventory/${id}/restock`, { method: 'POST', body: data, withBusinessId: false, fallbackError: 'Failed to restock product' });

  getProductMovements = (id: string) =>
    this.request<any[]>(`/inventory/${id}/movements`, { withBusinessId: false, fallbackError: 'Failed to fetch product movements' });

  // Customers & Credit
  getCustomers = () =>
    this.request<Customer[]>('/customers', { fallbackError: 'Failed to fetch customers' });

  addCustomer = (data: { name: string; phone_optional?: string; outstanding_balance?: number }) =>
    this.request<Customer>('/customers', { method: 'POST', body: data, fallbackError: 'Failed to add customer' });

  getCustomerLedger = (customerId: string) =>
    this.request<any[]>(`/customers/${customerId}/ledger`, { withBusinessId: false, fallbackError: 'Failed to fetch customer ledger' });

  recordCustomerPayment = (customerId: string, data: { amount: number; payment_method: string; notes?: string }) =>
    this.request<any>(`/customers/${customerId}/payment`, { method: 'POST', body: data, withBusinessId: false, fallbackError: 'Failed to record customer payment' });

  getPaymentReminder = (customerId: string, lang = 'Tamil') =>
    this.request<any>(`/customers/${customerId}/reminder`, { params: { lang }, withBusinessId: false, fallbackError: 'Failed to generate reminder' });

  // Expenses
  getExpenses = (filterPeriod = 'Today', category?: string) =>
    this.request<Expense[]>('/expenses', { params: { filter_period: filterPeriod, category }, fallbackError: 'Failed to fetch expenses' });

  addExpense = (data: { category: string; amount: number; description?: string; payment_method: string }) =>
    this.request<Expense>('/expenses', { method: 'POST', body: data, fallbackError: 'Failed to record expense' });

  deleteExpense = (id: string) =>
    this.request<any>(`/expenses/${id}`, { method: 'DELETE', withBusinessId: false, fallbackError: 'Failed to delete expense' });

  // Insights & Reports
  getInsightsReport = () =>
    this.request<any>('/insights/report', { fallbackError: 'Failed to fetch insights report' });

  queryAssistant = (question: string, businessId: string) =>
    this.request<any>('/insights/query', { method: 'POST', body: { question, business_id: businessId }, withBusinessId: false, fallbackError: 'Failed to query assistant' });

  // Notifications & Settings
  getNotifications = () =>
    this.request<SmartAlert[]>('/notifications', { fallbackError: 'Failed to fetch notifications' });

  getSettings = () =>
    this.request<any>('/settings', { fallbackError: 'Failed to fetch settings' });

  updateSettings = (data: Record<string, unknown>) =>
    this.request<any>('/settings', { method: 'PUT', body: data, fallbackError: 'Failed to update settings' });

  resetDemo = () =>
    this.request<any>('/settings/reset-demo', { method: 'POST', withBusinessId: false, fallbackError: 'Failed to reset demo' });

  exportData = () =>
    this.request<any>('/settings/export', { fallbackError: 'Failed to export data' });
}

export const api = new ApiClient();
