import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { setBusiness, setLanguage, showToast, refreshData } = useApp();

  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [selectedLang, setSelectedLang] = useState<'ta' | 'hi' | 'en'>('ta');
  const [businessType, setBusinessType] = useState('Tea Stall');
  const [isLoading, setIsLoading] = useState(false);

  const businessTypes = [
    { type: 'Tea Stall', icon: 'local_cafe' },
    { type: 'Kirana Store', icon: 'shopping_basket' },
    { type: 'Street Vendor', icon: 'bakery_dining' },
    { type: 'Small Retailer', icon: 'store' },
  ];

  const handleStartBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      showToast('Please enter your shop name', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const biz = await api.onboard({
        business_name: shopName.trim(),
        owner_name: ownerName.trim() || 'Shop Owner',
        business_type: businessType,
        preferred_language: selectedLang === 'ta' ? 'Tamil' : selectedLang === 'hi' ? 'Hindi' : 'English'
      });
      setBusiness(biz);
      setLanguage(selectedLang);
      showToast(`Welcome! ${biz.business_name} is ready.`, 'success');
      navigate('/');
    } catch (err: any) {
      showToast(err.message || 'Onboarding failed', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setIsLoading(true);
    try {
      const biz = await api.demoLogin();
      setBusiness(biz);
      setLanguage('ta');
      showToast('Welcome to Sri Murugan Tea & Kirana Demo!', 'success');
      navigate('/');
    } catch (err: any) {
      showToast('Demo login failed', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-xl border border-surface-container-high/60 flex flex-col gap-6">
        {/* Step Indicator */}
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1 flex-1 mr-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-primary-container">Step 1 of 4</span>
              <span className="text-on-surface-variant">Shop Setup</span>
            </div>
            <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden flex gap-1">
              <div className="w-1/4 h-full bg-primary-container rounded-full"></div>
              <div className="w-1/4 h-full bg-surface-container-highest rounded-full"></div>
              <div className="w-1/4 h-full bg-surface-container-highest rounded-full"></div>
              <div className="w-1/4 h-full bg-surface-container-highest rounded-full"></div>
            </div>
          </div>
          <button
            onClick={handleDemoLogin}
            className="text-xs font-bold text-on-surface-variant hover:text-primary transition-colors px-2 py-1"
          >
            Skip
          </button>
        </div>

        {/* Brand & Greeting */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-headline font-extrabold text-2xl shadow-md">
            V
          </div>
          <h1 className="font-headline font-extrabold text-2xl text-on-surface">VARAVU</h1>
          <p className="text-xs text-on-surface-variant font-medium">
            Your Entire Business, Managed by Voice
          </p>
        </div>

        {/* Welcoming Banner */}
        <div className="p-4 rounded-2xl bg-secondary-container/60 text-on-secondary-container flex items-center gap-3">
          <span className="material-symbols-outlined text-[24px] text-secondary">wb_sunny</span>
          <div className="flex flex-col">
            <span className="text-xs font-bold">Namaste! Ready to set up your digital khata?</span>
            <span className="text-[11px] text-on-surface-variant">Takes less than 1 minute</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleStartBusiness} className="flex flex-col gap-4">
          {/* Language Selector */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-on-surface">Speak in your language</label>
              <span className="text-[11px] font-semibold text-secondary flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">translate</span> Tanglish & Hinglish OK
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedLang('ta')}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  selectedLang === 'ta'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                தமிழ் (Tamil)
              </button>
              <button
                type="button"
                onClick={() => setSelectedLang('hi')}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  selectedLang === 'hi'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                हिन्दी (Hindi)
              </button>
              <button
                type="button"
                onClick={() => setSelectedLang('en')}
                className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                  selectedLang === 'en'
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Shop Name */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">Shop Name</label>
            <div className="flex items-center bg-surface-container-low rounded-xl px-3.5 min-h-[48px] focus-within:ring-2 focus-within:ring-primary/20">
              <span className="material-symbols-outlined text-on-surface-variant mr-2.5 text-[20px]">storefront</span>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Sri Murugan Tea & Kirana"
                className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
              />
            </div>
          </div>

          {/* Owner Name */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-on-surface-variant">Owner Name</label>
              <span className="text-[11px] text-outline">Optional</span>
            </div>
            <div className="flex items-center bg-surface-container-low rounded-xl px-3.5 min-h-[48px] focus-within:ring-2 focus-within:ring-primary/20">
              <span className="material-symbols-outlined text-on-surface-variant mr-2.5 text-[20px]">person</span>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Karthik"
                className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none"
              />
            </div>
          </div>

          {/* Business Type */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-on-surface-variant">Business Type</label>
            <div className="grid grid-cols-2 gap-2">
              {businessTypes.map((bt) => (
                <button
                  key={bt.type}
                  type="button"
                  onClick={() => setBusinessType(bt.type)}
                  className={`min-h-[44px] px-3 rounded-xl flex items-center gap-2 text-xs font-bold transition-all ${
                    businessType === bt.type
                      ? 'bg-secondary-container text-on-secondary-container shadow-xs'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{bt.icon}</span>
                  <span className="truncate">{bt.type}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full min-h-[50px] rounded-xl bg-primary-container text-on-primary font-headline font-bold text-sm shadow-md flex items-center justify-center gap-2 hover:bg-primary transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <span>{isLoading ? 'Creating Store...' : 'Start My Business'}</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full min-h-[46px] rounded-xl bg-surface-container text-on-surface font-headline font-semibold text-xs flex items-center justify-center gap-2 hover:bg-surface-container-high transition-all"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">play_circle</span>
              <span>Try Demo (No Login Needed)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
