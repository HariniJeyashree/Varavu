export type LangCode = 'ta' | 'hi' | 'en';

export const LANG_CONFIG: Record<LangCode, {
  label: string;
  shortLabel: string;
  nativeLabel: string;
  backendName: string;
  speechLang: string;
  subtitle: string;
}> = {
  ta: {
    label: 'Tamil + English (Tanglish)',
    shortLabel: 'தமிழ் / Tamil (Tanglish)',
    nativeLabel: 'தமிழ் / Tamil',
    backendName: 'Tamil',
    speechLang: 'ta-IN',
    subtitle: 'Natural Tamil-English code-mixing',
  },
  hi: {
    label: 'Hindi + English (Hinglish)',
    shortLabel: 'हिन्दी / Hindi (Hinglish)',
    nativeLabel: 'हिन्दी / Hindi',
    backendName: 'Hindi',
    speechLang: 'hi-IN',
    subtitle: 'Natural Hindi-English code-mixing',
  },
  en: {
    label: 'English',
    shortLabel: 'English',
    nativeLabel: 'English',
    backendName: 'English',
    speechLang: 'en-IN',
    subtitle: 'Standard retail vocabulary',
  },
};

export const formatINR = (amount: number): string =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`;

/** Recursively match a search query against nested strings, arrays, and objects. */
export const deepSearchMatch = (value: unknown, query: string): boolean => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (value == null) return false;
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).toLowerCase().includes(q);
  }
  if (Array.isArray(value)) {
    return value.some((item) => deepSearchMatch(item, q));
  }
  if (typeof value === 'object') {
    return Object.values(value).some((val) => deepSearchMatch(val, q));
  }
  return false;
};

/** Recursively extract a readable error message from nested error payloads. */
export const extractErrorMessage = (err: unknown, fallback = 'Request failed'): string => {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message || fallback;
  if (typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    return extractErrorMessage(obj.detail ?? obj.message ?? obj.error, fallback);
  }
  return fallback;
};

