import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { Customer } from '../types';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/Modal';
import { LANG_CONFIG, deepSearchMatch, formatINR } from '../utils/helpers';

export const CustomersPage: React.FC = () => {
  const { language, showToast, refreshData } = useApp();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [paymentCustomer, setPaymentCustomer] = useState<Customer | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(100);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [ledgerCustomer, setLedgerCustomer] = useState<Customer | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [reminderData, setReminderData] = useState<any | null>(null);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDebt, setNewDebt] = useState(0);

  const loadCustomers = useCallback(async () => {
    try {
      setCustomers(await api.getCustomers());
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentCustomer || paymentAmount <= 0) return;
    try {
      await api.recordCustomerPayment(paymentCustomer.id, {
        amount: paymentAmount,
        payment_method: paymentMethod,
        notes: 'Customer balance payment',
      });
      showToast(`Payment of ₹${paymentAmount} recorded for ${paymentCustomer.name}`, 'success');
      setPaymentCustomer(null);
      void loadCustomers();
      void refreshData();
    } catch (err: any) {
      showToast(err.message || 'Payment recording failed', 'error');
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await api.addCustomer({
        name: newName.trim(),
        phone_optional: newPhone.trim() || undefined,
        outstanding_balance: newDebt,
      });
      showToast(`Added ${newName} to customers`, 'success');
      setShowAddModal(false);
      setNewName('');
      setNewPhone('');
      setNewDebt(0);
      void loadCustomers();
      void refreshData();
    } catch (err: any) {
      showToast(err.message || 'Failed to add customer', 'error');
    }
  };

  const openLedger = async (c: Customer) => {
    setLedgerCustomer(c);
    try {
      setLedgerEntries(await api.getCustomerLedger(c.id));
    } catch {
      setLedgerEntries([]);
    }
  };

  const openReminder = async (c: Customer) => {
    try {
      setReminderData(await api.getPaymentReminder(c.id, LANG_CONFIG[language].backendName));
    } catch {
      showToast('Failed to generate reminder', 'error');
    }
  };

  const filteredCustomers = customers.filter((c) =>
    deepSearchMatch({ name: c.name, phone: c.phone_optional }, search)
  );
  const totalOutstanding = customers.reduce((sum, c) => sum + c.outstanding_balance, 0);

  return (
    <div className="flex flex-col gap-5 pb-24 max-w-4xl mx-auto">
      <div className="rounded-3xl bg-tertiary-fixed text-on-tertiary-fixed p-5 shadow-xs border border-tertiary-fixed-dim/40 flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-bold uppercase tracking-wider text-on-tertiary-fixed-variant">
            Total Customer Credit (Udhaar)
          </span>
          <span className="font-headline font-extrabold text-3xl sm:text-4xl tabular-nums">
            {formatINR(totalOutstanding)}
          </span>
          <span className="text-xs font-medium text-on-tertiary-fixed-variant">
            Across {customers.filter((c) => c.outstanding_balance > 0).length} customers with pending balance
          </span>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="min-h-[44px] px-4 rounded-xl bg-tertiary-container text-on-tertiary-container font-headline font-bold text-xs shadow-xs hover:bg-tertiary transition-colors flex items-center gap-1.5 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>Add Customer</span>
        </button>
      </div>

      <div className="relative flex items-center bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-xs px-3.5 min-h-[48px]">
        <span className="material-symbols-outlined text-on-surface-variant text-[20px] mr-2">search</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name or phone..."
          className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="font-headline font-bold text-sm text-on-surface">Customer Khata Ledger</span>
          <span className="text-xs font-semibold text-on-surface-variant">{filteredCustomers.length} registered</span>
        </div>

        {filteredCustomers.map((c) => (
          <div
            key={c.id}
            className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                <span className="material-symbols-outlined text-[22px]">person</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline font-bold text-base text-on-surface truncate">{c.name}</span>
                <span className="text-xs text-on-surface-variant truncate">{c.phone_optional || 'No phone recorded'}</span>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-container-high/40">
              <div className="flex flex-col items-start sm:items-end">
                <span className="text-[11px] font-semibold text-on-surface-variant">Due Balance</span>
                <span className={`font-headline font-bold text-base tabular-nums ${c.outstanding_balance > 0 ? 'text-error' : 'text-secondary'}`}>
                  {formatINR(c.outstanding_balance)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {c.outstanding_balance > 0 && (
                  <>
                    <button
                      onClick={() => {
                        setPaymentCustomer(c);
                        setPaymentAmount(c.outstanding_balance);
                        setPaymentMethod('cash');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold hover:bg-primary transition-colors flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]">payments</span>
                      <span>Pay</span>
                    </button>
                    <button
                      onClick={() => openReminder(c)}
                      className="px-2.5 py-1.5 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-1"
                      title="Send WhatsApp Reminder"
                    >
                      <span className="material-symbols-outlined text-[16px]">chat</span>
                      <span className="hidden sm:inline">Remind</span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => openLedger(c)}
                  className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors"
                  title="View Ledger"
                >
                  <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {paymentCustomer && (
        <Modal title={`Record Payment from ${paymentCustomer.name}`} onClose={() => setPaymentCustomer(null)}>
          <form onSubmit={handlePaymentSubmit} className="flex flex-col gap-3">
            <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between text-xs">
              <span>Current Outstanding Due:</span>
              <span className="font-bold text-sm text-error tabular-nums">₹{paymentCustomer.outstanding_balance}</span>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Amount Paid (₹)</label>
              <input
                type="number"
                min="1"
                max={paymentCustomer.outstanding_balance}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-base font-bold text-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
              >
                <option value="cash">Cash Counter</option>
                <option value="upi">UPI / GPay / PhonePe</option>
                <option value="other">Bank Transfer / Other</option>
              </select>
            </div>

            <div className="p-3 rounded-xl bg-secondary-container/40 flex items-center justify-between text-xs">
              <span>Remaining Balance After Payment:</span>
              <span className="font-bold text-sm text-secondary tabular-nums">
                ₹{Math.max(0, paymentCustomer.outstanding_balance - paymentAmount)}
              </span>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button type="button" onClick={() => setPaymentCustomer(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:bg-primary-container">
                Save Payment
              </button>
            </div>
          </form>
        </Modal>
      )}

      {reminderData && (
        <Modal
          title={(
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[22px]">chat</span>
              <h3 className="font-headline font-bold text-base text-on-surface">Payment Reminder</h3>
            </div>
          )}
          onClose={() => setReminderData(null)}
        >
          <p className="text-xs text-on-surface-variant">
            Copy this courteous reminder or tap to open directly in WhatsApp:
          </p>
          <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high text-xs font-medium text-on-surface">
            {reminderData.template}
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(reminderData.template);
                showToast('Copied reminder to clipboard!', 'success');
              }}
              className="px-4 py-2 rounded-xl bg-surface-container text-xs font-bold text-on-surface hover:bg-surface-container-high transition-colors"
            >
              Copy Text
            </button>
            {reminderData.whatsapp_url && (
              <a
                href={reminderData.whatsapp_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-bold shadow-xs hover:opacity-90 transition-opacity flex items-center gap-1.5"
              >
                <span>Open WhatsApp</span>
                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
              </a>
            )}
          </div>
        </Modal>
      )}

      {showAddModal && (
        <Modal title="Add New Customer" onClose={() => setShowAddModal(false)}>
          <form onSubmit={handleAddCustomer} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Customer Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Ramesh, Selvan"
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Phone Number (Optional)</label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98400 12345"
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Opening Balance / Debt (₹)</label>
              <input
                type="number"
                value={newDebt}
                onChange={(e) => setNewDebt(Number(e.target.value))}
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3 py-2 text-sm text-on-surface font-bold"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-on-surface-variant">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-xs hover:bg-primary-container">
                Save Customer
              </button>
            </div>
          </form>
        </Modal>
      )}

      {ledgerCustomer && (
        <Modal
          title={`Khata Ledger: ${ledgerCustomer.name}`}
          subtitle={`Current Due: ₹${ledgerCustomer.outstanding_balance}`}
          maxWidthClass="max-w-lg max-h-[85vh]"
          headerBorder
          onClose={() => setLedgerCustomer(null)}
        >
          <div className="overflow-y-auto flex flex-col gap-2">
            {ledgerEntries.length === 0 ? (
              <div className="p-6 text-center text-xs text-on-surface-variant">No credit transactions recorded yet.</div>
            ) : (
              ledgerEntries.map((e) => (
                <div key={e.id} className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[14px] ${
                        e.entry_type === 'payment_received' ? 'bg-secondary-container text-on-secondary-container' : 'bg-tertiary-fixed text-on-tertiary-fixed'
                      }`}
                    >
                      {e.entry_type === 'payment_received' ? '↓' : '↑'}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-semibold text-on-surface capitalize">{e.entry_type.replace('_', ' ')}</span>
                      <span className="text-[11px] text-on-surface-variant">
                        {e.description || 'Ledger entry'} • {new Date(e.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>
                  <span className={`font-headline font-bold text-sm tabular-nums ${e.entry_type === 'payment_received' ? 'text-secondary' : 'text-tertiary'}`}>
                    ₹{Math.round(e.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
