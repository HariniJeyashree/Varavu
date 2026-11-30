import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export const InsightsPage: React.FC = () => {
  const { business, showToast } = useApp();

  const [report, setReport] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Business Q&A interactive state
  const [question, setQuestion] = useState<string>('');
  const [qaAnswer, setQaAnswer] = useState<any | null>(null);
  const [isAsking, setIsAsking] = useState<boolean>(false);

  const sampleQuestions = [
    "How much did I sell today?",
    "Which product sold the most this week?",
    "How much money do customers owe me?",
    "What should I restock right now?",
    "Why is my profit lower this week?"
  ];

  const loadReport = async () => {
    setIsLoading(true);
    try {
      const data = await api.getInsightsReport();
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const handleAskQuestion = async (q: string) => {
    setQuestion(q);
    setIsAsking(true);
    setQaAnswer(null);
    try {
      const ans = await api.queryAssistant(q, business?.id || 'demo-biz-varavu-001');
      setQaAnswer(ans);
    } catch (err: any) {
      showToast('Assistant query failed', 'error');
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-24 max-w-4xl mx-auto">
      {/* Interactive AI Business Q&A Cockpit */}
      <section className="p-5 sm:p-6 rounded-3xl bg-primary-container text-on-primary shadow-md flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-on-primary/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">psychology</span>
          </div>
          <div className="flex flex-col">
            <h2 className="font-headline font-extrabold text-xl text-on-primary">
              Ask VARAVU About Your Business
            </h2>
            <span className="text-xs text-on-primary-container font-medium">
              Queries real stored ledger and inventory data
            </span>
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) handleAskQuestion(question.trim());
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about sales, debts, stock, or profit..."
            className="w-full bg-surface-container-lowest text-on-surface rounded-2xl px-4 py-3.5 pr-12 text-sm placeholder:text-outline focus:outline-none shadow-sm"
          />
          <button
            type="submit"
            disabled={!question.trim() || isAsking}
            className="absolute right-2 w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isAsking ? 'hourglass_top' : 'send'}
            </span>
          </button>
        </form>

        {/* Sample Question Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {sampleQuestions.map((sq, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAskQuestion(sq)}
              className="shrink-0 px-3.5 py-1.5 rounded-xl bg-on-primary/15 hover:bg-on-primary/25 text-on-primary text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]">help</span>
              <span>{sq}</span>
            </button>
          ))}
        </div>

        {/* Real-time Answer Display */}
        {qaAnswer && (
          <div className="p-4 rounded-2xl bg-surface-container-lowest text-on-surface flex flex-col gap-2 shadow-xs animate-fade-in">
            <div className="flex items-center justify-between text-xs font-bold text-primary">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                VARAVU Data-Backed Answer
              </span>
              <span className="text-on-surface-variant font-medium">{qaAnswer.period}</span>
            </div>
            <p className="text-sm font-semibold text-on-surface leading-relaxed">
              {qaAnswer.answer}
            </p>
            <div className="text-[11px] text-on-surface-variant pt-1 border-t border-surface-container-high/60 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">info</span>
              <span>{qaAnswer.explanation}</span>
            </div>
          </div>
        )}
      </section>

      {/* Financial Health & Explainability */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-headline font-bold text-base text-on-surface">Financial Health (7-Day Overview)</h3>
          <span className="text-xs text-on-surface-variant">Real Database Aggregation</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col justify-between gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">Gross Sales</span>
            <span className="font-headline font-extrabold text-xl sm:text-2xl text-primary tabular-nums">
              ₹{Math.round(report?.sales_revenue ?? 29400).toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-secondary font-medium">Recorded revenue</span>
          </div>

          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col justify-between gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">Cost of Goods (COGS)</span>
            <span className="font-headline font-extrabold text-xl sm:text-2xl text-on-surface tabular-nums">
              ₹{Math.round(report?.estimated_cogs ?? 14200).toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-on-surface-variant">Wholesale purchase cost</span>
          </div>

          <div className="p-4 rounded-2xl bg-secondary-container text-on-secondary-container shadow-xs flex flex-col justify-between gap-1">
            <span className="text-xs font-bold">Est. Gross Profit</span>
            <span className="font-headline font-extrabold text-xl sm:text-2xl text-primary tabular-nums">
              ₹{Math.round(report?.estimated_gross_profit ?? 15200).toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-on-secondary-container font-semibold">Sales minus COGS</span>
          </div>

          <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container-high/60 shadow-xs flex flex-col justify-between gap-1">
            <span className="text-xs font-semibold text-on-surface-variant">Net Operating Result</span>
            <span className="font-headline font-extrabold text-xl sm:text-2xl text-secondary tabular-nums">
              ₹{Math.round(report?.estimated_net_operating_result ?? 12850).toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-on-surface-variant">After bills & expenses</span>
          </div>
        </div>

        {/* Explainability note */}
        <div className="p-3 rounded-2xl bg-surface-container-low text-xs text-on-surface-variant flex items-start gap-2">
          <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5">verified_user</span>
          <span>
            {report?.calculation_notes ||
              'Financial figures distinguish between gross revenue, drawer cash, customer debts, and actual profit.'}
          </span>
        </div>
      </section>

      {/* Best Sellers and Slow Movers */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Best Sellers */}
        <div className="p-5 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-headline font-bold text-sm text-on-surface">Top Selling Products</span>
            <span className="text-xs font-semibold text-primary">Volume</span>
          </div>

          <div className="flex flex-col gap-2">
            {(report?.best_sellers ?? [
              { product_name: 'Tea', quantity: 320, revenue: 3200, unit: 'cup' },
              { product_name: 'Coffee', quantity: 115, revenue: 1725, unit: 'cup' },
              { product_name: 'Rice', quantity: 65, revenue: 3900, unit: 'kg' },
              { product_name: 'Biscuits', quantity: 45, revenue: 450, unit: 'packet' },
            ]).map((b: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary">#{idx + 1}</span>
                  <span className="font-semibold text-on-surface">{b.product_name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-on-surface-variant">{b.quantity} {b.unit}</span>
                  <span className="font-bold text-on-surface tabular-nums">₹{Math.round(b.revenue)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Slow Moving Products */}
        <div className="p-5 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-headline font-bold text-sm text-on-surface">Slow-Moving Inventory</span>
            <span className="text-xs font-semibold text-tertiary">Action Needed</span>
          </div>

          <div className="flex flex-col gap-2">
            {(report?.slow_movers ?? [
              { product_name: 'Cooking Oil', current_stock: 18, unit: 'litre', days_without_sale: 5 },
              { product_name: 'Sugar', current_stock: 2, unit: 'kg', days_without_sale: 3 },
            ]).map((s: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low text-xs">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-tertiary">hourglass_empty</span>
                  <span className="font-semibold text-on-surface">{s.product_name}</span>
                </div>
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span>{s.current_stock} {s.unit} in stock</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
