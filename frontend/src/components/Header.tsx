import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export const Header: React.FC = () => {
  const { business, language, setLanguage, languageLabel, isDemoMode, notificationsCount } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [showLangMenu, setShowLangMenu] = useState(false);

  const isLanding = location.pathname === '/landing';

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-surface/90 backdrop-blur-md border-b border-surface-container-high/60 shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
      <div className="max-w-7xl mx-auto h-16 px-4 md:px-6 flex items-center justify-between gap-3">
        {/* Brand & Shop Title */}
        <div 
          onClick={() => navigate('/')} 
          className="flex items-center gap-3 cursor-pointer min-w-0 group"
        >
          <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
            V
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-headline font-bold text-base text-primary tracking-tight">VARAVU</span>
              {isDemoMode && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>
                  Demo Mode
                </span>
              )}
            </div>
            <span className="text-xs text-on-surface-variant truncate font-medium">
              {business?.business_name || 'Sri Murugan Tea & Kirana'}
            </span>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Public Landing Link */}
          {!isLanding && (
            <button
              onClick={() => navigate('/landing')}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-primary hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">public</span>
              Public Site
            </button>
          )}

          {/* Language Selector Pill */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest border border-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-semibold shadow-xs active:scale-95 transition-all"
              title="Change speech & display language"
            >
              <span className="material-symbols-outlined text-[15px] text-primary">translate</span>
              <span className="hidden sm:inline truncate max-w-[130px]">{languageLabel}</span>
              <span className="sm:hidden">{language.toUpperCase()}</span>
              <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
            </button>

            {showLangMenu && (
              <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-surface-container-lowest border border-surface-container-high shadow-xl p-2 z-50 flex flex-col gap-1">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-on-surface-variant uppercase tracking-wider">
                  Supported Languages
                </div>
                <button
                  onClick={() => { setLanguage('ta'); setShowLangMenu(false); }}
                  className={`flex flex-col text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                    language === 'ta' ? 'bg-primary-container text-on-primary' : 'hover:bg-surface-container-low text-on-surface'
                  }`}
                >
                  <span className="font-semibold">தமிழ் / Tamil (Tanglish)</span>
                  <span className={`text-[11px] ${language === 'ta' ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
                    Natural Tamil-English code-mixing
                  </span>
                </button>
                <button
                  onClick={() => { setLanguage('hi'); setShowLangMenu(false); }}
                  className={`flex flex-col text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                    language === 'hi' ? 'bg-primary-container text-on-primary' : 'hover:bg-surface-container-low text-on-surface'
                  }`}
                >
                  <span className="font-semibold">हिन्दी / Hindi (Hinglish)</span>
                  <span className={`text-[11px] ${language === 'hi' ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
                    Natural Hindi-English code-mixing
                  </span>
                </button>
                <button
                  onClick={() => { setLanguage('en'); setShowLangMenu(false); }}
                  className={`flex flex-col text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                    language === 'en' ? 'bg-primary-container text-on-primary' : 'hover:bg-surface-container-low text-on-surface'
                  }`}
                >
                  <span className="font-semibold">English</span>
                  <span className={`text-[11px] ${language === 'en' ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
                    Standard retail vocabulary
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Notifications Button */}
          <button
            onClick={() => navigate('/notifications')}
            className="relative w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
            title="Notifications & Smart Alerts"
          >
            <span className="material-symbols-outlined text-[22px]">notifications</span>
            {notificationsCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-error border-2 border-surface"></span>
            )}
          </button>

          {/* Profile / Settings Button */}
          <button
            onClick={() => navigate('/settings')}
            className="w-9 h-9 rounded-full bg-primary-container text-on-primary flex items-center justify-center hover:opacity-90 active:scale-95 transition-all"
            title="Shop Settings"
          >
            <span className="material-symbols-outlined text-[20px]">store</span>
          </button>
        </div>
      </div>
    </header>
  );
};
