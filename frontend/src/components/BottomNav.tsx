import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const MORE_ITEMS = [
  { path: '/customers', title: 'Customers & Udhaar', desc: 'Credit ledgers', icon: 'person_book', boxCls: 'bg-primary/10 text-primary' },
  { path: '/expenses', title: 'Expenses', desc: 'Outflows & Bills', icon: 'payments', boxCls: 'bg-error/10 text-error' },
  { path: '/insights', title: 'Insights & Profit', desc: 'Reports & Q&A', icon: 'insights', boxCls: 'bg-secondary/10 text-secondary' },
  { path: '/notifications', title: 'Smart Alerts', desc: 'Low stock alerts', icon: 'notification_important', boxCls: 'bg-tertiary-fixed text-on-tertiary-fixed' },
  { path: '/settings', title: 'Settings & Data Export', desc: 'Languages, Reset Demo, and Backup', icon: 'settings', boxCls: 'bg-surface-container text-on-surface', spanFull: true },
];

export const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const navBtn = (path: string, icon: string, label: string) => (
    <button
      onClick={() => navigate(path)}
      className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
        isActive(path) ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
      }`}
    >
      <span
        className="material-symbols-outlined text-[24px]"
        style={{ fontVariationSettings: isActive(path) ? "'FILL' 1" : "'FILL' 0" }}
      >
        {icon}
      </span>
      <span className="text-[11px] leading-tight">{label}</span>
    </button>
  );

  return (
    <>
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
              {MORE_ITEMS.map((item) => (
                <button
                  key={item.path}
                  onClick={() => { navigate(item.path); setShowMoreMenu(false); }}
                  className={`${item.spanFull ? 'col-span-2 ' : ''}flex items-center gap-3 p-3.5 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors text-left`}
                >
                  <div className={`w-10 h-10 rounded-xl ${item.boxCls} flex items-center justify-center`}>
                    <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-sm text-on-surface">{item.title}</span>
                    <span className="text-xs text-on-surface-variant">{item.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest/95 backdrop-blur-lg border-t border-surface-container-high/60 shadow-[0_-2px_12px_rgba(0,0,0,0.04)] lg:hidden">
        <div className="grid grid-cols-5 h-16 items-center px-2">
          {navBtn('/', 'home', 'Home')}
          {navBtn('/transactions', 'receipt_long', 'Sales')}

          <div className="flex items-center justify-center -mt-6">
            <button
              onClick={() => navigate('/voice')}
              className="relative w-14 h-14 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-lg active:scale-95 transition-transform"
              title="Talk to VARAVU"
            >
              <span className="absolute inset-0 rounded-full bg-primary-fixed/30 animate-ping"></span>
              <span className="material-symbols-outlined relative text-[30px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                mic
              </span>
            </button>
          </div>

          {navBtn('/inventory', 'inventory_2', 'Stock')}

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
