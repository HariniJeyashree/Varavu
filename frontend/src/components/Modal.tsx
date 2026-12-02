import React from 'react';

interface ModalProps {
  title: React.ReactNode;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  headerBorder?: boolean;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-md',
  headerBorder = false,
  children,
}) => (
  <div
    className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className={`w-full ${maxWidthClass} bg-surface-container-lowest rounded-3xl p-6 shadow-2xl flex flex-col gap-4`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className={`flex items-center justify-between ${headerBorder ? 'border-b border-surface-container-high/40 pb-3' : ''}`}>
        <div className="flex flex-col">
          {typeof title === 'string' ? (
            <h3 className="font-headline font-bold text-base text-on-surface">{title}</h3>
          ) : (
            title
          )}
          {subtitle && <span className="text-xs text-on-surface-variant">{subtitle}</span>}
        </div>
        <button onClick={onClose} className="text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
      {children}
    </div>
  </div>
);

