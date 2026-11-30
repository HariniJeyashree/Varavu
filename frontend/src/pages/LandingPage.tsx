import React from 'react';
import { useNavigate } from 'react-router-dom';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface flex flex-col selection:bg-primary selection:text-on-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-surface-container-high/60">
        <div className="max-w-7xl mx-auto h-16 px-4 md:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-headline font-extrabold text-xl shadow-sm">
              V
            </div>
            <div className="flex flex-col">
              <span className="font-headline font-bold text-lg text-primary tracking-tight">VARAVU</span>
              <span className="text-[10px] text-on-surface-variant font-medium tracking-wide uppercase">
                Voice AI Business Operating Assistant
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/onboarding')}
              className="hidden sm:inline-flex px-4 py-2 rounded-xl text-xs font-semibold text-primary hover:bg-surface-container-low transition-colors"
            >
              Shop Setup
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded-xl bg-primary-container text-on-primary font-headline font-bold text-xs shadow-md hover:bg-primary transition-all active:scale-95"
            >
              Try Live Demo
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 px-4 md:px-8 max-w-6xl mx-auto text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold mb-6 shadow-xs animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
          <span>Built for Indian Kirana, Tea Stalls, Retailers & Street Vendors</span>
        </div>

        <h1 className="font-headline font-extrabold text-4xl sm:text-5xl md:text-6xl text-on-surface tracking-tight max-w-4xl leading-[1.15]">
          Run Your Business. <br />
          <span className="text-primary-container bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Just By Speaking.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg md:text-xl text-on-surface-variant max-w-2xl font-normal leading-relaxed">
          VARAVU helps small business owners track sales, expenses, stock and customer credit through natural voice conversations in Tamil, Hindi, and English.
        </p>

        {/* Hero CTAs */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto min-h-[52px] px-8 rounded-2xl bg-primary-container text-on-primary font-headline font-bold text-base shadow-lg hover:bg-primary transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <span>Try Live Demo</span>
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
          <button
            onClick={() => {
              const el = document.getElementById('features');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full sm:w-auto min-h-[52px] px-8 rounded-2xl bg-surface-container-lowest border border-surface-container-high text-on-surface font-headline font-semibold text-base hover:bg-surface-container transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[20px]">explore</span>
            <span>Explore Features</span>
          </button>
        </div>

        {/* Interactive Voice Interactive Demonstration Preview */}
        <div className="mt-14 w-full max-w-3xl rounded-3xl bg-surface-container-lowest p-6 shadow-xl border border-surface-container-high/60 flex flex-col gap-5 text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-error"></span>
              <span className="w-3 h-3 rounded-full bg-tertiary-fixed-dim"></span>
              <span className="w-3 h-3 rounded-full bg-secondary"></span>
              <span className="text-xs font-semibold text-on-surface-variant ml-2">VARAVU Voice Operating Layer</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-primary-container/10 text-primary text-[11px] font-bold">
              Tanglish & Hinglish Code-Mixed
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {/* User voice command */}
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-primary-container text-on-primary px-4 py-3 shadow-xs">
                <p className="text-sm font-medium">
                  "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen."
                </p>
                <span className="text-[10px] text-on-primary-container mt-1 block">Spoken naturally in Tanglish</span>
              </div>
            </div>

            {/* Assistant response */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 mt-1">
                <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
              </div>
              <div className="flex-1 rounded-2xl rounded-tl-xs bg-surface-container-low p-4 flex flex-col gap-3 border border-surface-container-high/40">
                <p className="text-sm font-semibold text-on-surface">
                  I understood your sale: 20 Teas (₹200) + 10 Coffees (₹150) = ₹350. Received ₹500 in cash.
                </p>

                <div className="p-3 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-on-surface">Total: ₹350 • Cash: ₹500</span>
                    <span className="text-[11px] text-secondary font-semibold">Change to return: ₹150</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-bold">
                    Pending Confirmation
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Language Section: Natural Code-Mixed Speech */}
      <section className="py-16 px-4 md:px-8 bg-surface-container-low/60 border-y border-surface-container-high/60">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center gap-10">
          <div className="flex-1 flex flex-col gap-4 text-left">
            <span className="text-xs font-bold text-primary uppercase tracking-wider">
              Zero Language Barriers
            </span>
            <h2 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
              Speak naturally in Tamil, Hindi or English. Mix languages the way you normally do.
            </h2>
            <p className="text-base text-on-surface-variant font-normal leading-relaxed">
              Real business owners don't speak in pure textbook sentences. You mix English terms like "sale", "order", "credit", "cash", and product names with your mother tongue.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-on-surface">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span>Tamil with Tanglish code-mixing & Roman-script typing</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm font-semibold text-on-surface">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span>Hindi with Hinglish code-mixing & Roman-script typing</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm font-semibold text-on-surface">
                <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
                <span>Indian retail English with colloquial terms</span>
              </div>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-2">
              <span className="text-[11px] font-bold text-primary uppercase">Tamil / Tanglish</span>
              <p className="text-sm font-medium text-on-surface italic">"Inniku 20 tea sale panninen."</p>
              <span className="text-xs text-on-surface-variant">Records 20 cups of tea sold today</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-2">
              <span className="text-[11px] font-bold text-primary uppercase">Hindi / Hinglish</span>
              <p className="text-sm font-medium text-on-surface italic">"Aaj 20 tea sell ki."</p>
              <span className="text-xs text-on-surface-variant">Records 20 cups of tea sold today</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-2">
              <span className="text-[11px] font-bold text-tertiary uppercase">Credit (Udhaar)</span>
              <p className="text-sm font-medium text-on-surface italic">"Kumar 200 rupees udhaar vachirukkar."</p>
              <span className="text-xs text-on-surface-variant">Updates Kumar's credit balance</span>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-2">
              <span className="text-[11px] font-bold text-secondary uppercase">Stock Intelligence</span>
              <p className="text-sm font-medium text-on-surface italic">"Stock la milk romba kammi irukku."</p>
              <span className="text-xs text-on-surface-variant">Queries milk stock and suggests restock</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="py-20 px-4 md:px-8 max-w-6xl mx-auto text-center flex flex-col gap-12">
        <div className="flex flex-col items-center gap-3">
          <span className="text-xs font-bold text-primary uppercase tracking-wider">
            Operational Capabilities
          </span>
          <h2 className="font-headline font-bold text-3xl sm:text-4xl text-on-surface">
            Everything Your Business Needs, Connected
          </h2>
          <p className="text-base text-on-surface-variant max-w-xl">
            Not just a digital khata. A full conversational operating layer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          {/* Card 1 */}
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary-container text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">mic</span>
            </div>
            <h3 className="font-headline font-bold text-lg text-on-surface">Voice-First Bookkeeping</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Record sales, expenses, and payments in seconds without typing. Previews editable confirmation cards before saving.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">inventory_2</span>
            </div>
            <h3 className="font-headline font-bold text-lg text-on-surface">Connected Inventory</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Stock automatically deducts when sales occur. Smart alerts notify you when milk, sugar, or oil fall below safety thresholds.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">person_book</span>
            </div>
            <h3 className="font-headline font-bold text-lg text-on-surface">Udhaar & Credit Ledgers</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Track customer debts, log partial payments, and generate friendly WhatsApp reminders in your customer's native language.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-surface-container text-on-surface flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">psychology</span>
            </div>
            <h3 className="font-headline font-bold text-lg text-on-surface">Business Memory & Q&A</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Ask "How much did Kumar pay today?" or "Which item sold the most this week?" and get answers from your actual shop data.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-error-container text-on-error-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">finance_mode</span>
            </div>
            <h3 className="font-headline font-bold text-lg text-on-surface">Explainable Financials</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Clear distinction between sales revenue, cash in drawer, credit issued, COGS, and estimated net operating profit.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high shadow-xs flex flex-col gap-3">
            <div className="w-12 h-12 rounded-2xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]">offline_bolt</span>
            </div>
            <h3 className="font-headline font-bold text-lg text-on-surface">100% Offline Demo Mode</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Zero API keys required to start. Includes pre-seeded Indian retail data and deterministic multilingual NLP.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 px-4 md:px-8 bg-primary-container text-on-primary">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center gap-6">
          <h2 className="font-headline font-extrabold text-3xl sm:text-4xl">
            Start Running Your Business with Voice
          </h2>
          <p className="text-base text-on-primary-container max-w-xl">
            Join the new wave of Indian micro-merchants simplifying bookkeeping through conversation.
          </p>
          <button
            onClick={() => navigate('/')}
            className="min-h-[52px] px-8 rounded-2xl bg-surface-container-lowest text-primary font-headline font-bold text-base shadow-xl hover:bg-surface-container transition-all active:scale-95"
          >
            Open Live Application
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center text-xs text-on-surface-variant border-t border-surface-container-high/60">
        <p>© 2026 VARAVU. Your Entire Business, Managed by Voice. Built for Indian Micro and Small Businesses.</p>
      </footer>
    </div>
  );
};
