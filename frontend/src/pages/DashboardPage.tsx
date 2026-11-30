import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { DashboardSummary } from '../types';
import { useApp } from '../context/AppContext';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { business, setPendingConfirmation } = useApp();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const summary = await api.getDashboardSummary();
      setData(summary);
    } catch (err) {
      console.error('Failed to load dashboard summary', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleQuickPrompt = async (promptText: string) => {
    try {
      const res = await api.processVoice({
        business_id: business?.id || 'demo-biz-varavu-001',
        transcript: promptText,
        language_hint: 'ta'
      });
      if (res.requires_confirmation) {
        setPendingConfirmation(res);
      } else {
        navigate('/voice', { state: { initialResult: res } });
      }
    } catch (err) {
      navigate('/voice');
    }
  };

  const todaySales = data?.today_sales ?? 4850;
  const cashReceived = data?.cash_received ?? 4100;
  const expenses = data?.today_expenses ?? 1150;
  const estProfit = data?.estimated_profit ?? 3700;
  const pendingCredit = data?.pending_credit ?? 2450;
  const totalProducts = data?.total_products ?? 8;
  const lowStockCount = data?.low_stock_count ?? 3;
  const salesGrowth = data?.sales_growth_pct ?? 12.0;
  const ordersCount = data?.today_orders_count ?? 34;
  const weeklySales = data?.weekly_sales ?? [
    { day: 'Mon', date: '25 May', amount: 3800, order_count: 24 },
    { day: 'Tue', date: '26 May', amount: 4200, order_count: 28 },
    { day: 'Wed', date: '27 May', amount: 4850, order_count: 34 },
    { day: 'Thu', date: '28 May', amount: 4100, order_count: 27 },
    { day: 'Fri', date: '29 May', amount: 4600, order_count: 31 },
    { day: 'Sat', date: '30 May', amount: 5200, order_count: 38 },
    { day: 'Sun', date: '31 May', amount: 4400, order_count: 29 },
  ];

  return (
    <div className="flex flex-col gap-5 pb-20">
      {/* Top Greeting & Date */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-on-surface-variant">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
          </span>
          <h1 className="font-headline font-bold text-xl sm:text-2xl text-on-surface truncate">
            Vanakkam! {business?.business_name || 'Sri Murugan Tea & Kirana'}
          </h1>
        </div>
        <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 shadow-xs">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            wb_sunny
          </span>
        </div>
      </div>

      {/* Prominent Hero Card: Talk to VARAVU */}
      <section className="relative overflow-hidden rounded-3xl bg-primary-container text-on-primary p-5 sm:p-6 shadow-md">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-primary-fixed/10 pointer-events-none"></div>
        <div className="absolute -left-6 -bottom-10 w-28 h-28 rounded-full bg-secondary-fixed/10 pointer-events-none"></div>

        <div className="relative flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-on-primary/15 text-on-primary text-[11px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim animate-pulse"></span>
              <span>Voice Assistant Ready</span>
            </div>
            <h2 className="font-headline font-extrabold text-2xl sm:text-3xl text-on-primary mt-1">
              Talk to VARAVU
            </h2>
            <p className="text-xs sm:text-sm text-on-primary-container font-medium">
              Just speak. I'll handle sales, inventory, and credit.
            </p>
          </div>

          <button
            onClick={() => navigate('/voice')}
            className="relative shrink-0 w-16 h-16 rounded-full bg-surface-container-lowest text-primary flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            title="Open Voice Assistant"
          >
            <span className="absolute inset-0 rounded-full bg-primary-fixed/40 animate-ping"></span>
            <span 
              className="material-symbols-outlined relative text-[32px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              mic
            </span>
          </button>
        </div>

        {/* Quick Voice Prompt Chips */}
        <div className="relative flex items-center gap-2 overflow-x-auto pt-4 mt-1 pb-1">
          <button
            onClick={() => handleQuickPrompt("Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.")}
            className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-on-primary/15 hover:bg-on-primary/25 text-on-primary text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">graphic_eq</span>
            <span>“20 tea & 10 coffee sale”</span>
          </button>
          <button
            onClick={() => handleQuickPrompt("Kumar 350 rupees udhaar vachirukkar.")}
            className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-on-primary/15 hover:bg-on-primary/25 text-on-primary text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">graphic_eq</span>
            <span>“Kumar ₹350 Udhaar”</span>
          </button>
          <button
            onClick={() => handleQuickPrompt("Stock la milk romba kammi irukku.")}
            className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-on-primary/15 hover:bg-on-primary/25 text-on-primary text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">graphic_eq</span>
            <span>“Check Milk Stock”</span>
          </button>
        </div>
      </section>

      {/* Financial Summary Cards */}
      <section className="flex flex-col gap-3">
        {/* Primary Highlight: Today's Sales */}
        <div className="rounded-2xl bg-surface-container-lowest p-4 sm:p-5 shadow-xs border border-surface-container-high/60 flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-xs font-semibold text-on-surface-variant">Today's Sales</span>
            <span className="font-headline font-extrabold text-3xl sm:text-4xl text-primary tabular-nums">
              ₹{todaySales.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              +{salesGrowth}% vs yest.
            </span>
            <span className="text-xs text-on-surface-variant font-medium">
              {ordersCount} orders today
            </span>
          </div>
        </div>

        {/* 3-Column Financial Breakdown */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 p-3 shadow-xs flex flex-col justify-between gap-1 min-w-0">
            <span className="text-[11px] font-semibold text-on-surface-variant truncate">Cash Received</span>
            <span className="font-headline font-bold text-base sm:text-lg text-on-surface tabular-nums truncate">
              ₹{cashReceived.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 p-3 shadow-xs flex flex-col justify-between gap-1 min-w-0">
            <span className="text-[11px] font-semibold text-on-surface-variant truncate">Expenses</span>
            <span className="font-headline font-bold text-base sm:text-lg text-error tabular-nums truncate">
              ₹{expenses.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="rounded-2xl bg-secondary-container p-3 shadow-xs flex flex-col justify-between gap-1 min-w-0">
            <span className="text-[11px] font-bold text-on-secondary-container truncate">Est. Profit</span>
            <span className="font-headline font-bold text-base sm:text-lg text-primary tabular-nums truncate">
              ₹{estProfit.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </section>

      {/* Secondary Metric Strip */}
      <section className="grid grid-cols-3 gap-2.5">
        <div 
          onClick={() => navigate('/customers')}
          className="rounded-2xl bg-surface-container-low p-3 flex flex-col gap-0.5 min-w-0 cursor-pointer hover:bg-surface-container transition-colors"
        >
          <span className="text-[11px] font-semibold text-on-surface-variant truncate">Pending Credit</span>
          <span className="font-headline font-bold text-sm sm:text-base text-on-surface tabular-nums">
            ₹{pendingCredit.toLocaleString('en-IN')}
          </span>
        </div>
        <div 
          onClick={() => navigate('/inventory')}
          className="rounded-2xl bg-surface-container-low p-3 flex flex-col gap-0.5 min-w-0 cursor-pointer hover:bg-surface-container transition-colors"
        >
          <span className="text-[11px] font-semibold text-on-surface-variant truncate">Total Products</span>
          <span className="font-headline font-bold text-sm sm:text-base text-on-surface tabular-nums">
            {totalProducts} items
          </span>
        </div>
        <div 
          onClick={() => navigate('/inventory')}
          className="rounded-2xl bg-tertiary-fixed p-3 flex flex-col gap-0.5 min-w-0 cursor-pointer hover:opacity-90 transition-opacity"
        >
          <span className="text-[11px] font-bold text-on-tertiary-fixed-variant truncate">Low Stock</span>
          <span className="font-headline font-bold text-sm sm:text-base text-on-tertiary-fixed tabular-nums">
            {lowStockCount} items
          </span>
        </div>
      </section>

      {/* Quick Action Buttons (48px+ Touch Targets) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          onClick={() => navigate('/transactions')}
          className="min-h-[48px] px-3.5 rounded-xl bg-primary-container text-on-primary font-headline font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-transform"
        >
          <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
          <span className="truncate">Record Sale</span>
        </button>
        <button
          onClick={() => navigate('/expenses')}
          className="min-h-[48px] px-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high text-on-surface font-headline font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-transform hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[18px] text-error">payments</span>
          <span className="truncate">Add Expense</span>
        </button>
        <button
          onClick={() => navigate('/customers')}
          className="min-h-[48px] px-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high text-on-surface font-headline font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-transform hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[18px] text-primary">person_add</span>
          <span className="truncate">Add Credit</span>
        </button>
        <button
          onClick={() => navigate('/inventory')}
          className="min-h-[48px] px-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high text-on-surface font-headline font-bold text-xs flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-transform hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary">inventory</span>
          <span className="truncate">Check Stock</span>
        </button>
      </section>

      {/* AI Business Insight Card */}
      <section className="rounded-2xl bg-gradient-to-r from-tertiary-fixed/60 to-secondary-container/60 p-4 shadow-xs border border-tertiary-fixed/50 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-surface-container-lowest text-tertiary flex items-center justify-center shrink-0 shadow-xs">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            auto_awesome
          </span>
        </div>
        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          <span className="text-[10px] font-bold text-on-tertiary-fixed-variant uppercase tracking-wider">
            VARAVU Insight
          </span>
          <p className="text-xs sm:text-sm font-semibold text-on-surface leading-snug">
            {data?.ai_insight || 'Tea is your best-selling product today. Milk stock is getting low.'}
          </p>
        </div>
      </section>

      {/* Weekly Sales Mini Bar Chart */}
      <section className="rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 p-4 shadow-xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-headline font-bold text-sm text-on-surface">Weekly Sales</span>
            <span className="text-[11px] text-on-surface-variant">Last 7 days performance</span>
          </div>
          <span className="font-headline font-bold text-sm text-primary tabular-nums">
            ₹{weeklySales.reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('en-IN')}
          </span>
        </div>

        {/* SVG Bento Bar Graph */}
        <div className="w-full h-24 pt-2">
          <div className="grid grid-cols-7 gap-2 h-full items-end pb-5 relative">
            {weeklySales.map((item, idx) => {
              const maxVal = Math.max(...weeklySales.map((w) => w.amount), 5500);
              const heightPercent = Math.max(15, Math.round((item.amount / maxVal) * 100));
              const isToday = idx === weeklySales.length - 1;
              return (
                <div key={idx} className="flex flex-col items-center h-full justify-end group">
                  <div 
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-lg transition-all group-hover:opacity-80 ${
                      isToday ? 'bg-primary-container' : 'bg-surface-container-high'
                    }`}
                    title={`${item.day}: ₹${item.amount}`}
                  ></div>
                  <span className={`text-[10px] mt-1 font-semibold ${isToday ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Top-Selling Products */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-headline font-bold text-sm text-on-surface">Top-Selling Products</h3>
          <span className="text-xs font-semibold text-primary">Today</span>
        </div>

        <div className="flex flex-col gap-2">
          {(data?.top_products && data.top_products.length > 0
            ? data.top_products
            : [
                { product_id: 'prod-tea', product_name: 'Tea', quantity_sold: 92, revenue: 920, unit: 'cup' },
                { product_id: 'prod-coffee', product_name: 'Coffee', quantity_sold: 43, revenue: 645, unit: 'cup' },
                { product_id: 'prod-rice', product_name: 'Rice', quantity_sold: 30, revenue: 1800, unit: 'kg' },
              ]
          ).map((p, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 flex items-center justify-between shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center font-bold text-xs text-primary">
                  #{idx + 1}
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-on-surface">{p.product_name}</span>
                  <span className="text-xs text-on-surface-variant">
                    {p.quantity_sold} {p.unit} sold
                  </span>
                </div>
              </div>
              <span className="font-headline font-bold text-sm text-primary tabular-nums">
                ₹{Math.round(p.revenue).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
