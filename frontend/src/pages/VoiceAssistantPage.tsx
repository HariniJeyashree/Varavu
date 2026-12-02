import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, DEFAULT_BUSINESS_ID } from '../api/client';
import { VoiceProcessResponse } from '../types';
import { useApp } from '../context/AppContext';
import { VoiceConfirmationModal } from '../components/VoiceConfirmationModal';
import { LANG_CONFIG } from '../utils/helpers';

const DESTINATIONS: Record<string, { label: string; path: string }> = {
  record_expense: { label: 'View in Expense Management', path: '/expenses' },
  record_payment: { label: 'View in Customers & Udhaar', path: '/customers' },
  record_credit: { label: 'View in Customers & Udhaar', path: '/customers' },
  record_sale: { label: 'View in Sales & Transactions', path: '/transactions' },
};

export const VoiceAssistantPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { business, language, languageLabel, isDemoMode, showToast, refreshData } = useApp();

  const [micState, setMicState] = useState<'idle' | 'listening' | 'transcribing' | 'processing' | 'success' | 'error'>('idle');
  const [transcript, setTranscript] = useState('');
  const [manualText, setManualText] = useState('');
  const [activeResponse, setActiveResponse] = useState<VoiceProcessResponse | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [savedDest, setSavedDest] = useState<{ label: string; path: string } | null>(null);
  const [samples, setSamples] = useState<any[]>([]);

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef('');
  const cancelledListenRef = useRef(false);
  const savedRef = useRef(false);

  const processSpokenTranscript = useCallback(async (text: string) => {
    setMicState('processing');
    savedRef.current = false;
    setSavedDest(null);
    try {
      const res = await api.processVoice({
        business_id: business?.id || DEFAULT_BUSINESS_ID,
        transcript: text,
        language_hint: language,
      });
      setActiveResponse(res);
      setMicState('idle');
      if (res.requires_confirmation) setShowConfirmModal(true);
    } catch (err: any) {
      showToast(err.message || 'Processing failed', 'error');
      setMicState('error');
    }
  }, [business?.id, language, showToast]);

  useEffect(() => {
    api.getVoiceSamples().then(setSamples).catch(() => {});
    const initial = (location.state as { initialResult?: VoiceProcessResponse } | null)?.initialResult;
    if (initial) {
      setTranscript(initial.original_transcript || '');
      setActiveResponse(initial);
      setSavedDest(null);
      if (initial.requires_confirmation) setShowConfirmModal(true);
    }
  }, [location.state]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      recognitionRef.current = null;
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = LANG_CONFIG[language].speechLang;

    recognition.onstart = () => {
      cancelledListenRef.current = false;
      setMicState('listening');
    };
    recognition.onresult = (event: any) => {
      const combined = Array.from(event.results as ArrayLike<any>)
        .map((r) => r[0]?.transcript || '')
        .join(' ')
        .trim();
      transcriptRef.current = combined;
      setTranscript(combined);
    };
    recognition.onerror = (event: any) => {
      if (event.error === 'not-allowed') {
        showToast('Microphone permission denied. Please allow mic access or type below.', 'error');
      } else if (event.error === 'no-speech') {
        showToast('No speech detected. Please speak again.', 'info');
      }
      setMicState('idle');
    };
    recognition.onend = () => {
      if (cancelledListenRef.current) {
        cancelledListenRef.current = false;
        setMicState('idle');
        return;
      }
      const finalText = transcriptRef.current.trim();
      if (finalText) {
        void processSpokenTranscript(finalText);
      } else {
        setMicState('idle');
      }
    };

    recognitionRef.current = recognition;
    return () => {
      cancelledListenRef.current = true;
      try {
        recognition.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [language, processSpokenTranscript, showToast]);

  const runAudioSimulation = (sampleText: string) => {
    setMicState('listening');
    setSavedDest(null);
    transcriptRef.current = '';
    setTranscript('');

    setTimeout(() => {
      setMicState('transcribing');
      transcriptRef.current = sampleText;
      setTranscript(sampleText);

      setTimeout(() => {
        void processSpokenTranscript(sampleText);
      }, 700);
    }, 1200);
  };

  const toggleListening = () => {
    if (micState === 'listening') {
      recognitionRef.current?.stop();
      setMicState('transcribing');
      return;
    }
    setSavedDest(null);
    setActiveResponse(null);
    transcriptRef.current = '';
    setTranscript('');
    try {
      if (recognitionRef.current) {
        recognitionRef.current.lang = LANG_CONFIG[language].speechLang;
        recognitionRef.current.start();
      } else {
        runAudioSimulation('Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.');
      }
    } catch {
      runAudioSimulation('Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualText.trim();
    if (!text) return;
    transcriptRef.current = text;
    setTranscript(text);
    setManualText('');
    void processSpokenTranscript(text);
  };

  const handleCancelModal = () => {
    setShowConfirmModal(false);
    if (!savedRef.current) {
      setActiveResponse(null);
      setTranscript('');
      transcriptRef.current = '';
      showToast('Voice entry cancelled', 'info');
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-24 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-low text-on-surface-variant text-xs font-semibold shadow-xs">
          <span className="material-symbols-outlined text-[16px] text-primary">translate</span>
          <span>{languageLabel}</span>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-xs font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
          <span>{isDemoMode ? 'Offline Demo Mode' : 'Connected API'}</span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl bg-surface-container-lowest border border-surface-container-high/60 p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-5">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-secondary-container/20 pointer-events-none"></div>

        <div className="relative flex flex-col items-center gap-4 z-10">
          <button
            onClick={toggleListening}
            className={`relative w-22 h-22 rounded-full flex items-center justify-center shadow-xl transition-all active:scale-95 ${
              micState === 'listening'
                ? 'bg-error text-on-error animate-pulse'
                : 'bg-primary-container text-on-primary hover:bg-primary'
            }`}
            title="Tap to speak"
          >
            {micState === 'listening' && (
              <span className="absolute inset-0 rounded-full bg-error/40 animate-ping"></span>
            )}
            <span
              className="material-symbols-outlined relative text-[40px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              {micState === 'listening' ? 'graphic_eq' : 'mic'}
            </span>
          </button>

          <div className="flex items-center justify-center gap-1.5 h-7 px-4">
            {[14, 22, 28, 16, 24, 18, 12].map((height, idx) => (
              <span
                key={idx}
                style={{ height: micState === 'listening' ? `${height}px` : '4px' }}
                className={`w-1 rounded-full transition-all duration-300 ${
                  micState === 'listening' ? 'bg-primary animate-pulse' : 'bg-surface-container-high'
                }`}
              ></span>
            ))}
          </div>

          <div className="flex flex-col items-center gap-0.5">
            <span className="font-headline font-bold text-lg text-primary">
              {micState === 'listening'
                ? 'Listening to your voice...'
                : micState === 'transcribing'
                ? 'Transcribing audio...'
                : micState === 'processing'
                ? 'Understanding business intent...'
                : 'Tap mic & speak naturally'}
            </span>
            <span className="text-xs text-on-surface-variant font-medium">
              Tamil, Tanglish, Hindi, Hinglish or English accepted
            </span>
          </div>
        </div>

        {transcript && (
          <div className="w-full p-4 rounded-2xl bg-surface-container-low border border-surface-container-high/60 flex flex-col gap-1 text-left animate-fade-in z-10">
            <span className="text-[10px] font-bold text-primary uppercase tracking-wider flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">record_voice_over</span>
              Detected Transcript
            </span>
            <p className="font-medium text-sm text-on-surface italic">"{transcript}"</p>
          </div>
        )}

        {activeResponse && !showConfirmModal && (
          <div className="w-full flex items-start gap-3 text-left p-4 rounded-2xl bg-secondary-container/40 border border-secondary-container animate-fade-in z-10">
            <div className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">{savedDest ? 'check_circle' : 'auto_awesome'}</span>
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-xs font-bold text-on-secondary-container">
                {savedDest ? 'Saved to Database' : 'VARAVU Assistant'}
              </span>
              <p className="text-sm font-semibold text-on-surface">
                {savedDest ? activeResponse.normalized_interpretation : activeResponse.assistant_message}
              </p>
              {savedDest ? (
                <button
                  type="button"
                  onClick={() => navigate(savedDest.path)}
                  className="mt-2 self-start px-3 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold shadow-xs active:scale-95 transition-all"
                >
                  {savedDest.label} →
                </button>
              ) : activeResponse.requires_confirmation ? (
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="mt-2 self-start px-3 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold shadow-xs active:scale-95 transition-all"
                >
                  View & Confirm Transaction
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleManualSubmit} className="relative flex items-center">
        <input
          type="text"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder="Or type voice command (e.g. 20 tea and 10 coffee sale)..."
          className="w-full bg-surface-container-lowest border border-surface-container-high rounded-2xl px-4 py-3.5 pr-12 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-xs"
        />
        <button
          type="submit"
          disabled={!manualText.trim()}
          className="absolute right-2 w-9 h-9 rounded-xl bg-primary-container text-on-primary flex items-center justify-center disabled:opacity-40 transition-opacity"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
        </button>
      </form>

      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
            Try 1-Click Realistic Voice Scenarios
          </span>
          <span className="text-[11px] text-secondary font-semibold">1-Tap Test</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {samples.map((s) => (
            <button
              key={s.id}
              onClick={() => runAudioSimulation(s.transcript)}
              className="p-3 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 hover:bg-surface-container-low transition-colors text-left flex items-start gap-2.5 shadow-xs group"
            >
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-on-primary transition-colors">
                <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-primary px-1.5 py-0.2 rounded bg-primary/10 uppercase">
                    {s.language}
                  </span>
                  <span className="text-xs font-bold text-on-surface">{s.category}</span>
                </div>
                <p className="text-xs font-medium text-on-surface-variant italic truncate mt-0.5">
                  "{s.transcript}"
                </p>
                <span className="text-[10px] text-outline truncate">{s.description}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {showConfirmModal && activeResponse && (
        <VoiceConfirmationModal
          data={activeResponse}
          onClose={handleCancelModal}
          onSuccess={() => {
            savedRef.current = true;
            setSavedDest(DESTINATIONS[activeResponse.intent] || DESTINATIONS.record_sale);
            void refreshData();
          }}
        />
      )}
    </div>
  );
};
