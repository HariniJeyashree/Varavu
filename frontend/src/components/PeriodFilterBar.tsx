import React from 'react';

const PERIODS = ['Today', 'Yesterday', 'This Week', 'This Month', 'All'];

interface PeriodFilterBarProps {
  value: string;
  onChange: (period: string) => void;
}

export const PeriodFilterBar: React.FC<PeriodFilterBarProps> = ({ value, onChange }) => (
  <div className="flex items-center gap-2 overflow-x-auto pb-1">
    {PERIODS.map((p) => (
      <button
        key={p}
        onClick={() => onChange(p)}
        className={`shrink-0 min-h-[40px] px-4 rounded-xl text-xs font-bold transition-all ${
          value === p
            ? 'bg-primary text-on-primary shadow-xs'
            : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
        }`}
      >
        {p}
      </button>
    ))}
  </div>
);

