import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Transaction, Product, Customer } from '../types';
import { useApp } from '../context/AppContext';

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { business, showToast, refreshData } = useApp();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filterPeriod, setFilterPeriod] = useState<string>('Today');
  const [search, setSearch] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // Manual transaction creation state
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [txType, setTxType] = useState<string>('sale');
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');

  const loadTransactions = async () => {
    setIsLoading(true);
    try {
      const data = await api.getTransactions(filterPeriod, search);
      setTransactions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
  }, [filterPeriod, search]);

  useEffect(() => {
    api.getInventory().then(setProducts).catch(() => {});
    api.getCustomers().then(setCustomers).catch(() => {});
  }, []);

  const handleReverse = async (txId: string) => {
    if (!window.confirm('Are you sure you want to reverse this transaction? Restores stock and customer credit.')) return;
    try {
      await api.reverseTransaction(txId);
      showToast('Transaction reversed successfully', 'success');
      loadTransactions();
      refreshData();
    } catch (err: any) {
      showToast(err.message || 'Reversal failed', 'error');
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === selectedProduct);
    if (!prod && txType === 'sale') {
      showToast('Please select a product', 'error');
      return;
    }

    const price = prod ? prod.selling_price : 0;
    const total = price * quantity;
    const isCredit = paymentMethod === 'credit';

    try {
      await api.createTransaction({
        type: isCredit ? 'credit_sale' : txType,
        total_amount: total,
        payment_method: paymentMethod,
        amount_paid: isCredit ? 0 : total,
        amount_due: isCredit ? total : 0,
        customer_id_optional: selectedCustomer || undefined,
        notes: `Manual counter entry for ${prod?.name || 'items'}`,
        source: 'manual',
        items: prod ? [{ product_id: prod.id, quantity, unit_price: price, subtotal: total }] : []
      });

      showToast('Transaction recorded successfully', 'success');
      setShowAddModal(false);
      loadTransactions();
      refreshData();
    } catch (err: any) {
      showToast(err.message || 'Creation failed', 'error');
    }
  };

  // Totals for top bento strip
  const totalAmount = transactions.reduce((acc, t) => acc + (t.status === 'completed' ? t.total_amount : 0), 0);
  const cashReceived = transactions.reduce((acc, t) => acc + (t.status === 'completed' ? t.amount_paid : 0), 0);
  const creditSales = transactions.reduce((acc, t) => acc + (t.status === 'completed' ? t.amount_due : 0), 0);
  const voiceCount = transactions.filter((t) => t.source === 'voice').length;
  const manualCount = transactions.length - voiceCount;

  return (
    <div className="flex flex-col gap-5 pb-24 max-w-4xl mx-auto">
      {/* 2x2 Bento Summary Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-primary-container text-on-primary rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-on-primary-container font-semibold">
            <span>Sales Total</span>
            <span className="material-symbols-outlined text-[18px]">trending_up</span>
          </div>
          <div className="font-headline font-extrabold text-2xl tabular-nums">
            ₹{Math.round(totalAmount).toLocaleString('en-IN')}
          </div>
          <span className="text-[11px] text-primary-fixed font-medium">+12% vs yest.</span>
        </div>

        <div className="bg-surface-container-lowest border border-surface-container-high/60 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-on-surface-variant font-semibold">
            <span>Orders Count</span>
            <span className="material-symbols-outlined text-[18px] text-primary">receipt_long</span>
          </div>
          <div className="font-headline font-extrabold text-2xl text-on-surface tabular-nums">
            {transactions.length}
          </div>
          <span className="text-[11px] text-on-surface-variant">{voiceCount} Voice • {manualCount} Manual</span>
        </div>

        <div className="bg-surface-container-low rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-on-surface-variant font-semibold">
            <span>Cash Received</span>
            <span className="w-2 h-2 rounded-full bg-secondary"></span>
          </div>
          <div className="font-headline font-extrabold text-xl text-primary tabular-nums">
            ₹{Math.round(cashReceived).toLocaleString('en-IN')}
          </div>
          <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
            <div 
              style={{ width: `${totalAmount > 0 ? Math.min(100, Math.round((cashReceived / totalAmount) * 100)) : 80}%` }}
              className="h-full bg-primary rounded-full"
            ></div>
          </div>
        </div>

        <div className="bg-tertiary-fixed/40 text-on-tertiary-fixed rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between text-xs text-on-tertiary-fixed-variant font-semibold">
            <span>Credit Issued</span>
            <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim"></span>
          </div>
          <div className="font-headline font-extrabold text-xl text-on-tertiary-fixed tabular-nums">
            ₹{Math.round(creditSales).toLocaleString('en-IN')}
          </div>
          <div className="w-full h-1.5 bg-tertiary-fixed rounded-full overflow-hidden">
            <div 
              style={{ width: `${totalAmount > 0 ? Math.min(100, Math.round((creditSales / totalAmount) * 100)) : 20}%` }}
              className="h-full bg-tertiary-container rounded-full"
            ></div>
          </div>
        </div>
      </section>

      {/* Search Bar */}
      <div className="relative flex items-center bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-xs px-3.5 min-h-[48px]">
        <span className="material-symbols-outlined text-on-surface-variant text-[20px] mr-2">search</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product, customer, or note..."
          className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
        />
        {search && (
          <button onClick={() => setSearch('')} className="text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>

      {/* Horizontal Date Filter Pills */}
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

      {/* Action Bar */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={() => setShowAddModal(true)}
          className="min-h-[48px] px-4 rounded-xl bg-primary text-on-primary font-headline font-bold text-xs shadow-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          <span>Add Transaction</span>
        </button>
        <button
          onClick={() => navigate('/voice')}
          className="min-h-[48px] px-4 rounded-xl bg-secondary-container text-on-secondary-container font-headline font-bold text-xs shadow-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            mic
          </span>
          <span>Voice Entry</span>
        </button>
      </div>

      {/* Transaction List */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-headline font-bold text-sm text-on-surface">Recent Transactions</h2>
          <span className="text-xs font-semibold text-on-surface-variant">
            Showing {transactions.length} entries
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[36px] text-outline">receipt</span>
            <span className="text-sm font-semibold text-on-surface">No transactions found</span>
            <span className="text-xs text-on-surface-variant">Try speaking a sale using the mic!</span>
          </div>
        ) : (
          transactions.map((tx) => (
            <div
              key={tx.id}
              className={`p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-2.5 transition-all ${
                tx.status === 'reversed' ? 'opacity-50 line-through' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      tx.type === 'credit_sale'
                        ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                        : tx.type === 'payment_received'
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-primary/10 text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {tx.type === 'credit_sale' ? 'credit_card' : tx.type === 'payment_received' ? 'payments' : 'storefront'}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-sm text-on-surface truncate">
                      {tx.customer_name ? `${tx.customer_name} • ` : ''}
                      {tx.items?.map((it) => `${it.quantity} ${it.product_name}`).join(', ') || tx.notes || 'Sale Order'}
                    </span>
                    <span className="text-xs text-on-surface-variant">
                      {new Date(tx.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} •{' '}
                      {new Date(tx.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0">
                  <span className="font-headline font-bold text-base text-primary tabular-nums">
                    ₹{Math.round(tx.total_amount).toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] font-semibold text-on-surface-variant uppercase">
                    {tx.payment_method}
                  </span>
                </div>
              </div>

              {/* Badges strip & Reversal */}
              <div className="flex items-center justify-between pt-1 border-t border-surface-container-high/40 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant text-[11px] font-medium">
                    <span className="material-symbols-outlined text-[13px]">
                      {tx.source === 'voice' ? 'mic' : 'edit'}
                    </span>
                    <span className="capitalize">{tx.source}</span>
                  </span>
                  {tx.amount_due > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-tertiary-fixed text-on-tertiary-fixed text-[11px] font-bold">
                      Udhaar: ₹{Math.round(tx.amount_due)}
                    </span>
                  )}
                  {tx.status === 'reversed' && (
                    <span className="px-2 py-0.5 rounded-md bg-error-container text-on-error-container text-[11px] font-bold">
                      Reversed
                    </span>
                  )}
                </div>

                {tx.status !== 'reversed' && (
                  <button
                    onClick={() => handleReverse(tx.id)}
                    className="text-[11px] font-semibold text-error hover:underline flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">undo</span>
                    <span>Reverse</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Manual Add Transaction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline font-bold text-base text-on-surface">Record Transaction Manually</h3>
              <button onClick={() => setShowAddModal(false)} className="text-on-surface-variant">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleAddManual} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Select Product</label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none"
                >
                  <option value="">-- Choose Product --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.selling_price}/{p.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface-variant">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="credit">Credit (Udhaar)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">Customer (Optional)</label>
                <select
                  value={selectedCustomer}
                  onChange={(e) => setSelectedCustomer(e.target.value)}
                  className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none"
                >
                  <option value="">-- Walk-in Counter --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Debt: ₹{c.outstanding_balance})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:bg-primary-container"
                >
                  Save Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
