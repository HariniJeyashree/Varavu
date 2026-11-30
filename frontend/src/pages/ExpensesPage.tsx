import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Expense } from '../types';
import { useApp } from '../context/AppContext';

export const ExpensesPage: React.FC = () => {
  const navigate = useNavigate();
  const { business, showToast, refreshData } = useApp();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filterPeriod, setFilterPeriod] = useState<string>('Today');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // Form State
  const [amount, setAmount] = useState<number>(250);
  const [category, setCategory] = useState<string>('transport');
  const [description, setDescription] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');

  const categories = [
    { id: 'transport', label: 'Transport', icon: 'local_shipping' },
    { id: 'electricity', label: 'Electricity / EB', icon: 'bolt' },
    { id: 'rent', label: 'Shop Rent', icon: 'storefront' },
    { id: 'staff', label: 'Staff / Helper Wages', icon: 'badge' },
    { id: 'stock_purchase', label: 'Stock Wholesale Purchase', icon: 'shopping_cart' },
    { id: 'maintenance', label: 'Maintenance & Service', icon: 'build' },
    { id: 'other', label: 'Other', icon: 'receipt' },
  ];

  const loadExpenses = async () => {
    setIsLoading(true);
    try {
      const data = await api.getExpenses(filterPeriod, filterCategory);
      setExpenses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [filterPeriod, filterCategory]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    try {
      await api.addExpense({
        category,
        amount,
        description: description.trim() || undefined,
        payment_method: paymentMethod
      });
      showToast(`Expense of ₹${amount} recorded`, 'success');
      setShowAddModal(false);
      setDescription('');
      loadExpenses();
      refreshData();
    } catch (err: any) {
      showToast(err.message || 'Failed to record expense', 'error');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!window.confirm('Delete this expense entry?')) return;
    try {
      await api.deleteExpense(id);
      showToast('Expense removed', 'success');
      loadExpenses();
      refreshData();
    } catch (err: any) {
      showToast('Failed to delete expense', 'error');
    }
  };

  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

  // Category distribution
  const catDistribution: Record<string, number> = {};
  expenses.forEach((e) => {
    catDistribution[e.category] = (catDistribution[e.category] || 0) + e.amount;
  });

  return (
    <div className="flex flex-col gap-5 pb-24 max-w-4xl mx-auto">
      {/* Top Expense Summary Banner */}
      <div className="rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 p-5 shadow-xs flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-on-surface-variant">
            {filterPeriod} Total Outflows
          </span>
          <span className="font-headline font-extrabold text-3xl sm:text-4xl text-error tabular-nums">
            ₹{Math.round(totalExpense).toLocaleString('en-IN')}
          </span>
          <span className="text-xs text-on-surface-variant">
            Across {expenses.length} operating payments
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="min-h-[44px] px-4 rounded-xl bg-error text-on-error font-headline font-bold text-xs shadow-xs hover:opacity-90 transition-opacity flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Add Expense</span>
          </button>
          <button
            onClick={() => navigate('/voice')}
            className="w-11 h-11 rounded-xl bg-primary-container text-on-primary flex items-center justify-center hover:bg-primary transition-colors"
            title="Voice Record Expense"
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              mic
            </span>
          </button>
        </div>
      </div>

      {/* Date Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['Today', 'Yesterday', 'This Week', 'This Month', 'All'].map((p) => (
          <button
            key={p}
            onClick={() => setFilterPeriod(p)}
            className={`shrink-0 min-h-[40px] px-4 rounded-xl text-xs font-bold transition-all ${
              filterPeriod === p
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Category Breakdown Bars */}
      {Object.keys(catDistribution).length > 0 && (
        <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-3">
          <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
            Spending by Category
          </span>
          <div className="flex flex-col gap-2.5">
            {Object.entries(catDistribution).map(([cat, amt]) => {
              const pct = totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
              return (
                <div key={cat} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="capitalize font-semibold text-on-surface">{cat.replace('_', ' ')}</span>
                    <span className="font-bold text-primary tabular-nums">
                      ₹{Math.round(amt)} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                    <div style={{ width: `${pct}%` }} className="h-full bg-error rounded-full"></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expense Entries List */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="font-headline font-bold text-sm text-on-surface">Expense Entries</span>
          <span className="text-xs font-semibold text-on-surface-variant">{expenses.length} records</span>
        </div>

        {expenses.length === 0 ? (
          <div className="p-8 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 text-center text-xs text-on-surface-variant">
            No expenses recorded for this period.
          </div>
        ) : (
          expenses.map((e) => (
            <div
              key={e.id}
              className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-error-container/40 text-error flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    {e.category === 'transport' ? 'local_shipping' : e.category === 'electricity' ? 'bolt' : 'payments'}
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-sm text-on-surface capitalize truncate">
                    {e.description || e.category.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {new Date(e.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} •{' '}
                    <span className="uppercase">{e.payment_method}</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-headline font-bold text-base text-error tabular-nums">
                  ₹{Math.round(e.amount).toLocaleString('en-IN')}
                </span>
                <button
                  onClick={() => handleDeleteExpense(e.id)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:text-error transition-colors"
                  title="Delete"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-base text-on-surface">Add Expense</h3>
              <button onClick={() => setShowAddModal(false)} className="text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Expense Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Amount Spent (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-base font-bold text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Description / Notes</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Auto fare to wholesale mandi"
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-error text-on-error text-xs font-bold shadow-xs hover:opacity-90"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
