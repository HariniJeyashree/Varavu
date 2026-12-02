import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Business, VoiceProcessResponse } from '../types';
import { api, DEFAULT_BUSINESS_ID } from '../api/client';
import { LANG_CONFIG, LangCode } from '../utils/helpers';

interface AppContextType {
  business: Business | null;
  setBusiness: (biz: Business | null) => void;
  language: LangCode;
  setLanguage: (lang: LangCode) => void;
  languageLabel: string;
  isVoiceOpen: boolean;
  setIsVoiceOpen: (open: boolean) => void;
  pendingConfirmation: VoiceProcessResponse | null;
  setPendingConfirmation: (res: VoiceProcessResponse | null) => void;
  notificationsCount: number;
  setNotificationsCount: (count: number) => void;
  isDemoMode: boolean;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [business, setBusinessState] = useState<Business | null>(null);
  const [language, setLanguageState] = useState<LangCode>(() => {
    const saved = localStorage.getItem('varavu_lang') as LangCode | null;
    return saved && saved in LANG_CONFIG ? saved : 'ta';
  });
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<VoiceProcessResponse | null>(null);
  const [notificationsCount, setNotificationsCount] = useState(0);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const setBusiness = useCallback((biz: Business | null) => {
    if (biz?.id) api.setBusinessId(biz.id);
    setBusinessState(biz);
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const setLanguage = useCallback((lang: LangCode) => {
    setLanguageState(lang);
    localStorage.setItem('varavu_lang', lang);
    api.updateSettings({ preferred_language: LANG_CONFIG[lang].backendName }).catch(() => { });
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [biz, settings, alerts] = await Promise.all([
        api.getCurrentBusiness(),
        api.getSettings(),
        api.getNotifications().catch(() => []),
      ]);
      setBusiness(biz);
      setIsDemoMode(settings.api_status?.demo_mode ?? true);
      setNotificationsCount(alerts.length);
    } catch {
      console.warn('Backend not yet reachable, using default demo store state');
      setBusinessState({
        id: DEFAULT_BUSINESS_ID,
        business_name: 'Sri Murugan Tea & Kirana',
        business_type: 'Tea Stall & Kirana Store',
        owner_name: 'Karthik Pandian',
        preferred_language: 'Tamil',
        currency: 'INR',
        created_at: new Date().toISOString(),
      });
      setIsDemoMode(true);
    }
  }, [setBusiness]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  return (
    <AppContext.Provider
      value={{
        business,
        setBusiness,
        language,
        setLanguage,
        languageLabel: LANG_CONFIG[language].label,
        isVoiceOpen,
        setIsVoiceOpen,
        pendingConfirmation,
        setPendingConfirmation,
        notificationsCount,
        setNotificationsCount,
        isDemoMode,
        toast,
        showToast,
        refreshData,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-xl bg-on-surface text-surface text-sm font-medium shadow-lg flex items-center gap-2 animate-bounce">
          <span className="material-symbols-outlined text-[18px]">
            {toast.type === 'error' ? 'error' : toast.type === 'info' ? 'info' : 'check_circle'}
          </span>
          <span>{toast.message}</span>
        </div>
      )}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
