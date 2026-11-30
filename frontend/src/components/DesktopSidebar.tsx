import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const DesktopSidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { business, isDemoMode } = useApp();

  const navItems = [
    { path: '/', label: 'Home Dashboard', icon: 'home' },
    { path: '/voice', label: 'AI Voice Assistant', icon: 'mic', highlight: true },
    { path: '/transactions', label: 'Sales & Transactions', icon: 'receipt_long' },
    { path: '/inventory', label: 'Inventory Management', icon: 'inventory_2' },
    { path: '/customers', label: 'Customers & Credit (Udhaar)', icon: 'person_book' },
    { path: '/expenses', label: 'Expense Management', icon: 'payments' },
    { path: '/insights', label: 'Business Insights & Reports', icon: 'insights' },
    { path: '/notifications', label: 'Smart Alerts', icon: 'notifications' },
    { path: '/settings', label: 'Settings & Profile', icon: 'settings' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className="hidden lg:flex flex-col w-64 xl:w-72 fixed inset-y-0 left-0 pt-20 pb-6 px-4 bg-surface-container-lowest border-r border-surface-container-high/60 z-30 justify-between">
      <div className="flex flex-col gap-6">
        {/* Shop Info Card */}
        <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high/40 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center font-bold text-base shadow-sm">
            <span className="material-symbols-outlined text-[20px]">storefront</span>
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="font-headline font-bold text-sm text-on-surface truncate">
              {business?.business_name || 'Sri Murugan Tea & Kirana'}
            </span>
            <span className="text-xs text-on-surface-variant truncate">
              {business?.owner_name || 'Karthik Pandian'}
            </span>
          </div>
        </div>

        {/* Talk to VARAVU CTA Button */}
        <button
          onClick={() => navigate('/voice')}
          className="w-full py-3.5 px-4 rounded-2xl bg-primary-container text-on-primary font-headline font-bold text-sm flex items-center justify-center gap-2.5 shadow-md hover:bg-primary transition-all active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[22px] animate-pulse">mic</span>
          <span>Talk to VARAVU</span>
        </button>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                  active
                    ? 'bg-primary text-on-primary font-semibold shadow-xs'
                    : item.highlight
                    ? 'bg-primary-container/10 text-primary hover:bg-primary-container/20 font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="flex flex-col gap-2 pt-4 border-t border-surface-container-high/60">
        <div className="flex items-center justify-between text-xs text-on-surface-variant px-1">
          <span>AI Status</span>
          <span className="font-semibold text-primary">
            {isDemoMode ? 'Offline Demo Mode' : 'Connected'}
          </span>
        </div>
        <button
          onClick={() => navigate('/landing')}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-primary hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">open_in_new</span>
          Public Product Landing
        </button>
      </div>
    </aside>
  );
};
