import React, { useState } from 'react';
import { VoiceProcessResponse } from '../types';
import { api, DEFAULT_BUSINESS_ID } from '../api/client';
import { useApp } from '../context/AppContext';

interface Props {
  data: VoiceProcessResponse;
  onClose: () => void;
  onSuccess: () => void;
}

export const VoiceConfirmationModal: React.FC<Props> = ({ data, onClose, onSuccess }) => {
  const { business, showToast, refreshData } = useApp();
  const hasZeroPriceItems = data.items?.some((it) => it.unit_price <= 0) ?? false;
  const [isEditing, setIsEditing] = useState(hasZeroPriceItems);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const [items, setItems] = useState(data.items || []);
  const [totalAmount, setTotalAmount] = useState(data.total_amount);
  const [amountPaid, setAmountPaid] = useState(data.amount_received ?? data.total_amount);
  const [amountDue, setAmountDue] = useState(data.amount_due ?? 0);
  const [paymentMethod, setPaymentMethod] = useState(data.payment_method || 'cash');
  const [customerName, setCustomerName] = useState(data.customer_name || '');
  const [customerId, setCustomerId] = useState(data.customer_id || '');
  const [needsClarification, setNeedsClarification] = useState(data.requires_clarification);

  const handleClarificationSelect = (opt: string) => {
    setCustomerName(opt);
    setCustomerId('');
    setNeedsClarification(false);
  };

  const syncTotals = (nextTotal: number, method = paymentMethod) => {
    const safeTotal = Math.max(0, nextTotal);
    setTotalAmount(safeTotal);
    if (method === 'credit') {
      setAmountPaid(0);
      setAmountDue(safeTotal);
    } else {
      setAmountPaid(safeTotal);
      setAmountDue(0);
    }
  };

  const handleItemChange = (index: number, newQty: number, newPrice?: number) => {
    const updated = items.map((it, idx) => {
      if (idx !== index) return it;
      const qty = Math.max(1, newQty);
      const price = Math.max(0, newPrice ?? it.unit_price);
      return { ...it, quantity: qty, unit_price: price, subtotal: qty * price };
    });
    setItems(updated);
    syncTotals(updated.reduce((sum, it) => sum + it.subtotal, 0));
  };

  const handleConfirmSave = async () => {
    if ((data.intent === 'record_credit' || paymentMethod === 'credit') && !customerName.trim()) {
      showToast('Please select or enter a customer name for credit (Udhaar)', 'error');
      setIsEditing(true);
      return;
    }
    if (totalAmount <= 0) {
      showToast('Please enter an amount greater than ₹0 before saving', 'error');
      setIsEditing(true);
      return;
    }

    setIsSaving(true);
    try {
      await api.confirmVoice({
        business_id: business?.id || DEFAULT_BUSINESS_ID,
        intent: data.intent,
        items,
        total_amount: totalAmount,
        amount_paid: amountPaid,
        amount_due: amountDue,
        payment_method: paymentMethod,
        customer_id: customerId || undefined,
        customer_name: customerName || undefined,
        original_transcript: data.original_transcript,
        expense_category: data.expense_category,
        expense_amount: totalAmount,
        expense_description: data.original_transcript,
      });

      setIsSaved(true);
      showToast(`Saved to today's ledger (₹${Math.round(totalAmount)})`, 'success');
      onSuccess();
      await refreshData();

      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      showToast(err.message || 'Failed to save transaction', 'error');
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
      onClick={() => { if (!isSaving) onClose(); }}
    >
      <div
        className="w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container-high/60 overflow-hidden flex flex-col max-h-[90vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 pb-3 flex items-center justify-between border-b border-surface-container-high/40 bg-surface-container-low/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">
                {data.intent === 'record_expense' ? 'payments' : data.intent === 'record_credit' ? 'credit_card' : 'receipt_long'}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline font-bold text-base text-on-surface">
                {data.intent === 'record_expense' ? 'Confirm Expense' : data.intent === 'record_credit' ? 'Confirm Credit (Udhaar)' : 'Confirm Sale Breakdown'}
              </span>
              <span className="text-xs text-on-surface-variant font-medium">
                {data.language} • {data.speech_style}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high/60 flex flex-col gap-1">
            <span className="text-[11px] font-bold text-primary uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">graphic_eq</span> Spoken Audio
            </span>
            <p className="text-sm font-medium text-on-surface italic">"{data.original_transcript}"</p>
          </div>

          {needsClarification && data.clarification_prompt && (
            <div className="p-4 rounded-2xl bg-tertiary-fixed/40 border border-tertiary-fixed flex flex-col gap-2">
              <div className="flex items-center gap-2 text-on-tertiary-fixed font-semibold text-sm">
                <span className="material-symbols-outlined text-[20px] text-tertiary">help</span>
                <span>{data.clarification_prompt}</span>
              </div>
              {data.clarification_options && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {data.clarification_options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleClarificationSelect(opt)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1 transition-all ${
                        customerName === opt
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">person</span>
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {data.warnings && data.warnings.length > 0 && (
            <div className="p-3 rounded-xl bg-error-container/40 border border-error-container text-on-error-container text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-error shrink-0">warning</span>
              <span>{data.warnings.join(' • ')}</span>
            </div>
          )}

          {items.length > 0 ? (
            <div className="flex flex-col rounded-2xl bg-surface-container-low p-3.5 gap-2.5">
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                Product Breakdown
              </span>
              <div className="flex flex-col gap-2 divide-y divide-surface-container-high/60">
                {items.map((it, idx) => (
                  <div key={idx} className="pt-2 first:pt-0 flex items-center justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-sm text-on-surface truncate">
                        {it.product_name}
                        {!it.matched && (
                          <span className="ml-1.5 text-[10px] font-bold text-tertiary bg-tertiary-fixed px-1.5 py-0.5 rounded">
                            Unlisted
                          </span>
                        )}
                      </span>
                      {isEditing ? (
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-on-surface-variant">
                          <span>₹</span>
                          <input
                            type="number"
                            min="0"
                            value={it.unit_price}
                            onChange={(e) => handleItemChange(idx, it.quantity, Number(e.target.value))}
                            className="w-14 bg-surface-container-lowest rounded border border-surface-container-high px-1.5 py-0.5 text-xs font-bold text-on-surface"
                          />
                          <span>per {it.unit}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-on-surface-variant">₹{it.unit_price} per {it.unit}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 bg-surface-container-lowest rounded-lg border border-surface-container-high px-2 py-1">
                          <button
                            type="button"
                            onClick={() => handleItemChange(idx, it.quantity - 1)}
                            className="w-5 h-5 rounded flex items-center justify-center font-bold text-on-surface hover:bg-surface-container"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={it.quantity}
                            onChange={(e) => handleItemChange(idx, Number(e.target.value) || 1)}
                            className="w-12 text-center font-bold text-xs bg-transparent focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleItemChange(idx, it.quantity + 1)}
                            className="w-5 h-5 rounded flex items-center justify-center font-bold text-on-surface hover:bg-surface-container"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-on-surface-variant">
                          Qty: <strong className="text-on-surface">{it.quantity}</strong>
                        </span>
                      )}
                      <span className="font-headline font-bold text-sm text-on-surface tabular-nums min-w-[50px] text-right">
                        ₹{Math.round(it.subtotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="h-px bg-surface-container-high my-1"></div>

              <div className="flex items-center justify-between font-headline font-bold text-base text-primary">
                <span>Calculated Total</span>
                <span className="tabular-nums">₹{Math.round(totalAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <span>Cash Received</span>
                <span className="font-semibold text-secondary tabular-nums">₹{Math.round(amountPaid)}</span>
              </div>
              {amountDue > 0 && (
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Pending Due (Udhaar)</span>
                  <span className="font-semibold text-tertiary tabular-nums">₹{Math.round(amountDue)}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col rounded-2xl bg-surface-container-low p-4 gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface-variant">
                  {data.intent === 'record_expense' ? 'Expense Amount' : 'Amount'}
                </span>
                {isEditing ? (
                  <input
                    type="number"
                    min="1"
                    value={totalAmount}
                    onChange={(e) => syncTotals(Number(e.target.value))}
                    className="w-28 text-right bg-surface-container-lowest rounded-lg px-2.5 py-1 font-headline font-bold text-lg text-primary border border-surface-container-high focus:outline-none"
                  />
                ) : (
                  <span className="font-headline font-bold text-xl text-primary tabular-nums">
                    ₹{Math.round(totalAmount)}
                  </span>
                )}
              </div>
              {data.expense_category && (
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Category</span>
                  <span className="font-semibold text-on-surface capitalize">{data.expense_category}</span>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-surface-container-low">
              <span className="text-[11px] font-semibold text-on-surface-variant">Customer</span>
              {isEditing ? (
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setCustomerId('');
                  }}
                  placeholder="Optional customer"
                  className="bg-surface-container-lowest rounded-lg px-2 py-1 text-xs border border-surface-container-high focus:outline-none"
                />
              ) : (
                <span className="text-xs font-bold text-on-surface truncate">
                  {customerName || 'Walk-in Counter'}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1 p-3 rounded-xl bg-surface-container-low">
              <span className="text-[11px] font-semibold text-on-surface-variant">Payment Method</span>
              {isEditing ? (
                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    const m = e.target.value;
                    setPaymentMethod(m);
                    syncTotals(totalAmount, m);
                  }}
                  className="bg-surface-container-lowest rounded-lg px-2 py-1 text-xs border border-surface-container-high focus:outline-none"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="credit">Credit (Udhaar)</option>
                </select>
              ) : (
                <span className="text-xs font-bold text-on-surface uppercase tracking-wider">
                  {paymentMethod}
                </span>
              )}
            </div>
          </div>

          {isSaved && (
            <div className="p-3.5 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center gap-2.5 animate-fade-in">
              <span className="material-symbols-outlined text-[24px]">verified</span>
              <span className="font-semibold text-sm">
                Saved to today's ledger (₹{Math.round(totalAmount)})
              </span>
            </div>
          )}
        </div>

        <div className="p-5 pt-3 border-t border-surface-container-high/40 bg-surface-container-lowest flex flex-col gap-2.5 shrink-0">
          {!isSaved && (
            <>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmSave}
                className="w-full min-h-[48px] rounded-xl bg-primary-container text-on-primary font-headline font-bold text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-all hover:bg-primary disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                <span>{isSaving ? 'Saving to Database...' : 'Confirm and Save'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditing(!isEditing)}
                  className="min-h-[44px] rounded-xl bg-surface-container text-on-surface text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                  <span>{isEditing ? 'Done Editing' : 'Edit Details'}</span>
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl bg-surface-container-low text-on-surface-variant text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                  <span>Cancel</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
