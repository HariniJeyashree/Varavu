import React, { createContext, useContext, useState, useEffect } from 'react';
import { Business, VoiceProcessResponse } from '../types';
import { api } from '../api/client';

interface AppContextType {
  business: Business | null;
  setBusiness: (biz: Business | null) => void;
  language: 'ta' | 'hi' | 'en';
  setLanguage: (lang: 'ta' | 'hi' | 'en') => void;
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
  const [business, setBusiness] = useState<Business | null>(null);
  const [language, setLanguageState] = useState<'ta' | 'hi' | 'en'>('ta');
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState<VoiceProcessResponse | null>(null);
  const [notificationsCount, setNotificationsCount] = useState(3);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const setLanguage = (lang: 'ta' | 'hi' | 'en') => {
    setLanguageState(lang);
    localStorage.setItem('varavu_lang', lang);
  };

  const getLanguageLabel = () => {
    switch (language) {
      case 'ta':
        return 'Tamil + English (Tanglish)';
      case 'hi':
        return 'Hindi + English (Hinglish)';
      case 'en':
      default:
        return 'English';
    }
  };

  const refreshData = async () => {
    try {
      const biz = await api.getCurrentBusiness();
      setBusiness(biz);
      const settings = await api.getSettings();
      setIsDemoMode(settings.api_status?.demo_mode ?? true);
    } catch (err) {
      console.warn('Backend not yet reachable, using default demo store state');
      setBusiness({
        id: 'demo-biz-varavu-001',
        business_name: 'Sri Murugan Tea & Kirana',
        business_type: 'Tea Stall & Kirana Store',
        owner_name: 'Karthik Pandian',
        preferred_language: 'Tamil',
        currency: 'INR',
        created_at: new Date().toISOString()
      });
      setIsDemoMode(true);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('varavu_lang') as 'ta' | 'hi' | 'en';
    if (saved) setLanguageState(saved);
    refreshData();
  }, []);

  return (
    <AppContext.Provider
      value={{
        business,
        setBusiness,
        language,
        setLanguage,
        languageLabel: getLanguageLabel(),
        isVoiceOpen,
        setIsVoiceOpen,
        pendingConfirmation,
        setPendingConfirmation,
        notificationsCount,
        setNotificationsCount,
        isDemoMode,
        toast,
        showToast,
        refreshData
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
