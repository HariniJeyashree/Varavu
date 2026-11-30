import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export const SettingsPage: React.FC = () => {
  const { business, language, setLanguage, isDemoMode, showToast, refreshData } = useApp();

  const [settingsData, setSettingsData] = useState<any | null>(null);
  const [shopName, setShopName] = useState(business?.business_name || '');
  const [ownerName, setOwnerName] = useState(business?.owner_name || '');
  const [businessType, setBusinessType] = useState(business?.business_type || 'Tea Stall & Kirana Store');
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    api.getSettings().then(setSettingsData).catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.updateSettings({
        business_name: shopName,
        owner_name: ownerName,
        business_type: businessType
      });
      showToast('Shop profile updated successfully', 'success');
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all demo data back to clean sample state? This will restore initial products, transactions, and customers.')) {
      return;
    }
    setIsResetting(true);
    try {
      await api.resetDemo();
      showToast('Demo data reset successfully!', 'success');
      await refreshData();
    } catch (err: any) {
      showToast(err.message || 'Reset failed', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  const handleExportData = async () => {
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `varavu_business_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Export downloaded successfully', 'success');
    } catch (err) {
      showToast('Export failed', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-24 max-w-3xl mx-auto">
      <div className="flex flex-col gap-1 px-1 pt-1">
        <h1 className="font-headline font-bold text-xl sm:text-2xl text-on-surface">Settings & Profile</h1>
        <span className="text-xs text-on-surface-variant font-medium">
          Manage shop details, language code-mixing preferences, and data backup
        </span>
      </div>

      {/* Language Preferences Card */}
      <section className="p-5 sm:p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary text-[24px]">translate</span>
          <div className="flex flex-col">
            <h2 className="font-headline font-bold text-base text-on-surface">Spoken & Interface Language</h2>
            <span className="text-xs text-on-surface-variant">
              Code-mixing is automatically enabled without forcing pure textbook vocabulary
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
              language === 'ta'
                ? 'bg-primary-container text-on-primary border-primary-container shadow-sm'
                : 'bg-surface-container-low text-on-surface border-surface-container-high hover:bg-surface-container'
            }`}
          >
            <span className="font-headline font-bold text-sm">தமிழ் / Tamil</span>
            <span className={`text-xs ${language === 'ta' ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
              Includes natural Tanglish speech & Roman-script typing
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLanguage('hi')}
            className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
              language === 'hi'
                ? 'bg-primary-container text-on-primary border-primary-container shadow-sm'
                : 'bg-surface-container-low text-on-surface border-surface-container-high hover:bg-surface-container'
            }`}
          >
            <span className="font-headline font-bold text-sm">हिन्दी / Hindi</span>
            <span className={`text-xs ${language === 'hi' ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
              Includes natural Hinglish speech & Roman-script typing
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1 transition-all ${
              language === 'en'
                ? 'bg-primary-container text-on-primary border-primary-container shadow-sm'
                : 'bg-surface-container-low text-on-surface border-surface-container-high hover:bg-surface-container'
            }`}
          >
            <span className="font-headline font-bold text-sm">English</span>
            <span className={`text-xs ${language === 'en' ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
              Standard Indian retail terminology
            </span>
          </button>
        </div>
      </section>

      {/* Shop Profile Form */}
      <section className="p-5 sm:p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-4">
        <h2 className="font-headline font-bold text-base text-on-surface">Business Profile</h2>

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">Shop Name</label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="bg-surface-container-low border border-surface-container-high rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Owner Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">Business Category</label>
              <input
                type="text"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="bg-surface-container-low border border-surface-container-high rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="self-end mt-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      </section>

      {/* System Status & AI Connection */}
      <section className="p-5 sm:p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-3">
        <h2 className="font-headline font-bold text-base text-on-surface">API & Architecture Status</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-on-surface">Speech Provider (STT)</span>
              <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-semibold text-[10px]">
                {settingsData?.api_status?.stt_provider?.mode || 'Active'}
              </span>
            </div>
            <span className="text-on-surface-variant">
              {settingsData?.api_status?.stt_provider?.description || 'Multilingual STT Adapter with offline fallback'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-on-surface">Intelligence Engine</span>
              <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-semibold text-[10px]">
                {isDemoMode ? 'Offline Demo Engine' : 'OpenAI Structured API'}
              </span>
            </div>
            <span className="text-on-surface-variant">
              {isDemoMode
                ? 'High-precision deterministic rule-based NLP engine running offline without external API keys'
                : 'OpenAI GPT structured outputs model'}
            </span>
          </div>
        </div>

        {/* Currency & Security */}
        <div className="flex items-center justify-between text-xs text-on-surface-variant pt-2 border-t border-surface-container-high/40">
          <span>Operating Currency: <strong className="text-on-surface">INR (₹)</strong></span>
          <span>Database: <strong className="text-on-surface">SQLAlchemy Local DB</strong></span>
        </div>
      </section>

      {/* Data Backup & Demo Reset Actions */}
      <section className="p-5 sm:p-6 rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 shadow-xs flex flex-col gap-3">
        <h2 className="font-headline font-bold text-base text-on-surface">Data Management</h2>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <button
            onClick={handleExportData}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-surface-container text-on-surface text-xs font-bold hover:bg-surface-container-high transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Export Store Data (JSON)</span>
          </button>

          <button
            onClick={handleResetDemo}
            disabled={isResetting}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-error-container text-on-error-container text-xs font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            <span>{isResetting ? 'Resetting...' : 'Reset Demo Data to Fresh'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
