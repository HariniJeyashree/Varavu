import {
  Business, Product, Customer, Transaction, Expense,
  DashboardSummary, VoiceProcessResponse, SmartAlert
} from '../types';

const API_BASE = '/api';

export const api = {
  // Auth & Onboarding
  async demoLogin(): Promise<Business> {
    const res = await fetch(`${API_BASE}/auth/demo-login`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to load demo business');
    return res.json();
  },

  async onboard(data: { business_name: string; business_type: string; owner_name: string; preferred_language: string }): Promise<Business> {
    const res = await fetch(`${API_BASE}/auth/onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to onboard');
    return res.json();
  },

  async getCurrentBusiness(): Promise<Business> {
    const res = await fetch(`${API_BASE}/auth/current`);
    if (!res.ok) throw new Error('Failed to fetch current business');
    return res.json();
  },

  // Dashboard Summary
  async getDashboardSummary(): Promise<DashboardSummary> {
    const res = await fetch(`${API_BASE}/dashboard/summary`);
    if (!res.ok) throw new Error('Failed to fetch dashboard summary');
    return res.json();
  },

  // Voice Assistant
  async processVoice(data: {
    transcript?: string;
    audio_base64?: string;
    audio_mime?: string;
    language_hint?: string;
    business_id: string;
  }): Promise<VoiceProcessResponse> {
    const res = await fetch(`${API_BASE}/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to process voice instruction');
    return res.json();
  },

  async confirmVoice(data: any): Promise<{ success: boolean; message: string; entity_id?: string }> {
    const res = await fetch(`${API_BASE}/voice/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to confirm transaction');
    return res.json();
  },

  async getVoiceSamples(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/voice/samples`);
    if (!res.ok) throw new Error('Failed to fetch voice samples');
    return res.json();
  },

  // Transactions
  async getTransactions(filterPeriod = 'Today', search?: string): Promise<Transaction[]> {
    const params = new URLSearchParams({ filter_period: filterPeriod });
    if (search) params.append('search', search);
    const res = await fetch(`${API_BASE}/transactions?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch transactions');
    return res.json();
  },

  async createTransaction(data: any): Promise<Transaction> {
    const res = await fetch(`${API_BASE}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to create transaction');
    return res.json();
  },

  async reverseTransaction(txId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/transactions/${txId}/reverse`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to reverse transaction');
    return res.json();
  },

  // Inventory
  async getInventory(): Promise<Product[]> {
    const res = await fetch(`${API_BASE}/inventory`);
    if (!res.ok) throw new Error('Failed to fetch inventory');
    return res.json();
  },

  async addProduct(data: any): Promise<Product> {
    const res = await fetch(`${API_BASE}/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to add product');
    return res.json();
  },

  async updateProduct(id: string, data: any): Promise<Product> {
    const res = await fetch(`${API_BASE}/inventory/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to update product');
    return res.json();
  },

  async restockProduct(id: string, data: { quantity: number; purchase_price?: number; notes?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/inventory/${id}/restock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to restock product');
    return res.json();
  },

  async getProductMovements(id: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/inventory/${id}/movements`);
    if (!res.ok) throw new Error('Failed to fetch product movements');
    return res.json();
  },

  // Customers & Credit
  async getCustomers(): Promise<Customer[]> {
    const res = await fetch(`${API_BASE}/customers`);
    if (!res.ok) throw new Error('Failed to fetch customers');
    return res.json();
  },

  async addCustomer(data: { name: string; phone_optional?: string; outstanding_balance?: number }): Promise<Customer> {
    const res = await fetch(`${API_BASE}/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to add customer');
    return res.json();
  },

  async getCustomerLedger(customerId: string): Promise<any[]> {
    const res = await fetch(`${API_BASE}/customers/${customerId}/ledger`);
    if (!res.ok) throw new Error('Failed to fetch customer ledger');
    return res.json();
  },

  async recordCustomerPayment(customerId: string, data: { amount: number; payment_method: string; notes?: string }): Promise<any> {
    const res = await fetch(`${API_BASE}/customers/${customerId}/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to record customer payment');
    return res.json();
  },

  async getPaymentReminder(customerId: string, lang = 'Tamil'): Promise<any> {
    const res = await fetch(`${API_BASE}/customers/${customerId}/reminder?lang=${lang}`);
    if (!res.ok) throw new Error('Failed to generate reminder');
    return res.json();
  },

  // Expenses
  async getExpenses(filterPeriod = 'Today', category?: string): Promise<Expense[]> {
    const params = new URLSearchParams({ filter_period: filterPeriod });
    if (category) params.append('category', category);
    const res = await fetch(`${API_BASE}/expenses?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch expenses');
    return res.json();
  },

  async addExpense(data: { category: string; amount: number; description?: string; payment_method: string }): Promise<Expense> {
    const res = await fetch(`${API_BASE}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to record expense');
    return res.json();
  },

  async deleteExpense(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/expenses/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete expense');
    return res.json();
  },

  // Insights & Reports
  async getInsightsReport(): Promise<any> {
    const res = await fetch(`${API_BASE}/insights/report`);
    if (!res.ok) throw new Error('Failed to fetch insights report');
    return res.json();
  },

  async queryAssistant(question: string, businessId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/insights/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, business_id: businessId })
    });
    if (!res.ok) throw new Error('Failed to query assistant');
    return res.json();
  },

  // Notifications & Alerts
  async getNotifications(): Promise<SmartAlert[]> {
    const res = await fetch(`${API_BASE}/notifications`);
    if (!res.ok) throw new Error('Failed to fetch notifications');
    return res.json();
  },

  // Settings
  async getSettings(): Promise<any> {
    const res = await fetch(`${API_BASE}/settings`);
    if (!res.ok) throw new Error('Failed to fetch settings');
    return res.json();
  },

  async updateSettings(data: any): Promise<any> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to update settings');
    return res.json();
  },

  async resetDemo(): Promise<any> {
    const res = await fetch(`${API_BASE}/settings/reset-demo`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to reset demo');
    return res.json();
  },

  async exportData(): Promise<any> {
    const res = await fetch(`${API_BASE}/settings/export`);
    if (!res.ok) throw new Error('Failed to export data');
    return res.json();
  }
};
