import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { SmartAlert } from '../types';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<SmartAlert[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getNotifications()
      .then(setAlerts)
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-5 pb-24 max-w-3xl mx-auto">
      <div className="flex items-center justify-between px-1 pt-1">
        <div className="flex flex-col">
          <h1 className="font-headline font-bold text-xl sm:text-2xl text-on-surface">Smart Alerts</h1>
          <span className="text-xs text-on-surface-variant font-medium">
            Contextual business recommendations & critical reminders
          </span>
        </div>
        <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
          {alerts.length} Active
        </span>
      </div>

      <div className="flex flex-col gap-3.5">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-5 rounded-3xl bg-surface-container-lowest border shadow-xs flex flex-col gap-3 ${
              alert.type === 'warning'
                ? 'border-tertiary-fixed'
                : alert.type === 'info'
                ? 'border-secondary-container'
                : 'border-surface-container-high/60'
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    alert.type === 'warning'
                      ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                      : alert.type === 'info'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-primary-container/10 text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {alert.type === 'warning'
                      ? 'warning'
                      : alert.type === 'info'
                      ? 'credit_card'
                      : 'notification_important'}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-xs uppercase tracking-wider text-on-surface-variant">
                    {alert.category}
                  </span>
                  <h3 className="font-headline font-bold text-sm sm:text-base text-on-surface">
                    {alert.title}
                  </h3>
                </div>
              </div>
              <span className="text-[11px] text-on-surface-variant font-medium shrink-0">
                {alert.timestamp}
              </span>
            </div>

            {/* Explainability Breakdown (What Happened, Why it matters, Next Action) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="p-3 rounded-2xl bg-surface-container-low flex flex-col gap-1">
                <span className="font-bold text-on-surface">What happened</span>
                <span className="text-on-surface-variant leading-relaxed">{alert.what_happened}</span>
              </div>
              <div className="p-3 rounded-2xl bg-surface-container-low flex flex-col gap-1">
                <span className="font-bold text-on-surface">Why it matters</span>
                <span className="text-on-surface-variant leading-relaxed">{alert.why_it_matters}</span>
              </div>
            </div>

            {/* Suggested Action Bar */}
            <div className="flex items-center justify-between pt-2 border-t border-surface-container-high/40 text-xs">
              <div className="flex items-center gap-1.5 text-on-surface font-medium truncate mr-2">
                <span className="material-symbols-outlined text-[16px] text-secondary">lightbulb</span>
                <span className="truncate">{alert.suggested_action}</span>
              </div>
              <button
                onClick={() => navigate(alert.action_link)}
                className="px-3.5 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold hover:bg-primary transition-colors shrink-0 flex items-center gap-1"
              >
                <span>{alert.action_label}</span>
                <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
