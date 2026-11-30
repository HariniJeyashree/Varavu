import React, { useState } from 'react';
import { VoiceProcessResponse } from '../types';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

interface Props {
  data: VoiceProcessResponse;
  onClose: () => void;
  onSuccess: () => void;
}

export const VoiceConfirmationModal: React.FC<Props> = ({ data, onClose, onSuccess }) => {
  const { business, showToast, refreshData } = useApp();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Editable local state
  const [items, setItems] = useState(data.items || []);
  const [totalAmount, setTotalAmount] = useState(data.total_amount);
  const [amountPaid, setAmountPaid] = useState(data.amount_received ?? data.total_amount);
  const [amountDue, setAmountDue] = useState(data.amount_due ?? 0);
  const [paymentMethod, setPaymentMethod] = useState(data.payment_method || 'cash');
  const [customerName, setCustomerName] = useState(data.customer_name || '');
  const [customerId, setCustomerId] = useState(data.customer_id || '');

  // Handle clarification selection
  const handleClarificationSelect = (opt: string) => {
    setCustomerName(opt);
    data.requires_clarification = false;
  };

  const handleItemQtyChange = (index: number, newQty: number) => {
    const updated = [...items];
    updated[index].quantity = Math.max(1, newQty);
    updated[index].subtotal = updated[index].quantity * updated[index].unit_price;
    setItems(updated);

    const newTotal = updated.reduce((sum, it) => sum + it.subtotal, 0);
    setTotalAmount(newTotal);
    if (paymentMethod === 'cash') {
      setAmountPaid(newTotal);
      setAmountDue(0);
    } else if (paymentMethod === 'credit') {
      setAmountPaid(0);
      setAmountDue(newTotal);
    }
  };

  const handleConfirmSave = async () => {
    setIsSaving(true);
    try {
      await api.confirmVoice({
        business_id: business?.id || 'demo-biz-varavu-001',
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
        expense_description: data.original_transcript
      });

      setIsSaved(true);
      showToast(`Saved to today's ledger (₹${Math.round(totalAmount)})`, 'success');
      await refreshData();

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      showToast(err.message || 'Failed to save transaction', 'error');
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div 
        className="w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl border border-surface-container-high/60 overflow-hidden flex flex-col max-h-[90vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 pb-3 flex items-center justify-between border-b border-surface-container-high/40 bg-surface-container-low/40">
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
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {/* Spoken Transcript Bubble */}
          <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high/60 flex flex-col gap-1">
            <span className="text-[11px] font-bold text-primary uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">graphic_eq</span> Spoken Audio
            </span>
            <p className="text-sm font-medium text-on-surface italic">
              "{data.original_transcript}"
            </p>
          </div>

          {/* Clarification Box if Ambiguous */}
          {data.requires_clarification && data.clarification_prompt && (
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

          {/* Warnings (Stock shortages, etc.) */}
          {data.warnings && data.warnings.length > 0 && (
            <div className="p-3 rounded-xl bg-error-container/40 border border-error-container text-on-error-container text-xs flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-error shrink-0">warning</span>
              <span>{data.warnings.join(' • ')}</span>
            </div>
          )}

          {/* Items Table / Breakdown */}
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
                      </span>
                      <span className="text-xs text-on-surface-variant">
                        ₹{it.unit_price} per {it.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 bg-surface-container-lowest rounded-lg border border-surface-container-high px-2 py-1">
                          <button
                            onClick={() => handleItemQtyChange(idx, it.quantity - 1)}
                            className="w-5 h-5 rounded flex items-center justify-center font-bold text-on-surface hover:bg-surface-container"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-bold text-xs">{it.quantity}</span>
                          <button
                            onClick={() => handleItemQtyChange(idx, it.quantity + 1)}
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

              {/* Financial Totals */}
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
            /* Single Amount / Expense / Payment View */
            <div className="flex flex-col rounded-2xl bg-surface-container-low p-4 gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-on-surface-variant">
                  {data.intent === 'record_expense' ? 'Expense Amount' : 'Amount'}
                </span>
                <span className="font-headline font-bold text-xl text-primary tabular-nums">
                  ₹{Math.round(totalAmount)}
                </span>
              </div>
              {data.expense_category && (
                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  <span>Category</span>
                  <span className="font-semibold text-on-surface capitalize">{data.expense_category}</span>
                </div>
              )}
            </div>
          )}

          {/* Customer / Payment Method Details */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-surface-container-low">
              <span className="text-[11px] font-semibold text-on-surface-variant">Customer</span>
              {isEditing ? (
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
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
                    if (m === 'credit') {
                      setAmountPaid(0);
                      setAmountDue(totalAmount);
                    } else {
                      setAmountPaid(totalAmount);
                      setAmountDue(0);
                    }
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

          {/* Success Banner */}
          {isSaved && (
            <div className="p-3.5 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center gap-2.5 animate-fade-in">
              <span className="material-symbols-outlined text-[24px]">verified</span>
              <span className="font-semibold text-sm">
                Saved to today's ledger (₹{Math.round(totalAmount)})
              </span>
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="p-5 pt-3 border-t border-surface-container-high/40 bg-surface-container-lowest flex flex-col gap-2.5">
          {!isSaved && (
            <>
              <button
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
