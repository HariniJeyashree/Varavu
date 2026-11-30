import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      {/* "More" Drawer Modal for Mobile */}
      {showMoreMenu && (
        <div 
          className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex flex-col justify-end lg:hidden animate-fade-in"
          onClick={() => setShowMoreMenu(false)}
        >
          <div 
            className="w-full bg-surface-container-lowest rounded-t-3xl p-5 shadow-2xl flex flex-col gap-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-1.5 bg-surface-container-high rounded-full mx-auto mb-1"></div>
            <div className="flex items-center justify-between">
              <span className="font-headline font-bold text-lg text-on-surface">More Operations</span>
              <button 
                onClick={() => setShowMoreMenu(false)}
                className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => { navigate('/customers'); setShowMoreMenu(false); }}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">person_book</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-on-surface">Customers & Udhaar</span>
                  <span className="text-xs text-on-surface-variant">Credit ledgers</span>
                </div>
              </button>

              <button
                onClick={() => { navigate('/expenses'); setShowMoreMenu(false); }}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">payments</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-on-surface">Expenses</span>
                  <span className="text-xs text-on-surface-variant">Outflows & Bills</span>
                </div>
              </button>

              <button
                onClick={() => { navigate('/insights'); setShowMoreMenu(false); }}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">insights</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-on-surface">Insights & Profit</span>
                  <span className="text-xs text-on-surface-variant">Reports & Q&A</span>
                </div>
              </button>

              <button
                onClick={() => { navigate('/notifications'); setShowMoreMenu(false); }}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">notification_important</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-on-surface">Smart Alerts</span>
                  <span className="text-xs text-on-surface-variant">Low stock alerts</span>
                </div>
              </button>

              <button
                onClick={() => { navigate('/settings'); setShowMoreMenu(false); }}
                className="col-span-2 flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-surface-container text-on-surface flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">settings</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-sm text-on-surface">Settings & Data Export</span>
                  <span className="text-xs text-on-surface-variant">Languages, Reset Demo, and Backup</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest/95 backdrop-blur-lg border-t border-surface-container-high/60 shadow-[0_-2px_12px_rgba(0,0,0,0.04)] lg:hidden">
        <div className="grid grid-cols-5 h-16 items-center px-2">
          {/* 1. Home */}
          <button
            onClick={() => navigate('/')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              isActive('/') ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span 
              className="material-symbols-outlined text-[24px]"
              style={{ fontVariationSettings: isActive('/') ? "'FILL' 1" : "'FILL' 0" }}
            >
              home
            </span>
            <span className="text-[11px] leading-tight">Home</span>
          </button>

          {/* 2. Transactions */}
          <button
            onClick={() => navigate('/transactions')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              isActive('/transactions') ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span 
              className="material-symbols-outlined text-[24px]"
              style={{ fontVariationSettings: isActive('/transactions') ? "'FILL' 1" : "'FILL' 0" }}
            >
              receipt_long
            </span>
            <span className="text-[11px] leading-tight">Sales</span>
          </button>

          {/* 3. Center Voice FAB */}
          <div className="flex items-center justify-center -mt-6">
            <button
              onClick={() => navigate('/voice')}
              className="relative w-14 h-14 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-lg active:scale-95 transition-transform"
              title="Talk to VARAVU"
            >
              <span className="absolute inset-0 rounded-full bg-primary-fixed/30 animate-ping"></span>
              <span 
                className="material-symbols-outlined relative text-[30px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                mic
              </span>
            </button>
          </div>

          {/* 4. Inventory */}
          <button
            onClick={() => navigate('/inventory')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              isActive('/inventory') ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span 
              className="material-symbols-outlined text-[24px]"
              style={{ fontVariationSettings: isActive('/inventory') ? "'FILL' 1" : "'FILL' 0" }}
            >
              inventory_2
            </span>
            <span className="text-[11px] leading-tight">Stock</span>
          </button>

          {/* 5. More */}
          <button
            onClick={() => setShowMoreMenu(true)}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[24px]">grid_view</span>
            <span className="text-[11px] leading-tight">More</span>
          </button>
        </div>
      </nav>
    </>
  );
};
