import os
from typing import Any, Dict, List, Optional


class STTProviderBase:
    """Base class for Speech-To-Text providers with shared status and fallback helpers."""
    provider_name = "Base STT"

    def transcribe_audio(self, audio_data: bytes, audio_mime: Optional[str] = None, language_hint: Optional[str] = None) -> Dict[str, Any]:
        raise NotImplementedError

    def get_provider_status(self) -> Dict[str, Any]:
        raise NotImplementedError

    @staticmethod
    def _status(provider: str, active: bool, mode: str, description: str) -> Dict[str, Any]:
        return {
            "provider": provider,
            "active": active,
            "configured": active,
            "mode": mode,
            "description": description,
        }

    @staticmethod
    def _demo_fallback(audio_data: bytes, audio_mime: Optional[str], language_hint: Optional[str], warning: Optional[str] = None) -> Dict[str, Any]:
        res = DemoSTTProvider().transcribe_audio(audio_data, audio_mime, language_hint)
        if warning:
            res["warning"] = warning
        return res

    @staticmethod
    def supported_languages() -> List[str]:
        return [
            "Tamil (including Tanglish code-mixing)",
            "Hindi (including Hinglish code-mixing)",
            "English",
        ]


class DemoSTTProvider(STTProviderBase):
    """Offline deterministic STT simulator requiring no API credentials."""

    SIMULATIONS = {
        "ta": ("Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.", "Tamil (Tanglish)"),
        "hi": ("Aaj 20 tea and 10 coffee sell kiye. Cash 500 mila.", "Hindi (Hinglish)"),
        "en": ("I sold 20 teas and 10 coffees today. Received 500 in cash.", "English"),
    }

    def transcribe_audio(self, audio_data: bytes, audio_mime: Optional[str] = None, language_hint: Optional[str] = None) -> Dict[str, Any]:
        transcript, lang_detected = self.SIMULATIONS.get(language_hint or "en", self.SIMULATIONS["en"])
        return {
            "transcript": transcript,
            "provider": "demo",
            "language_detected": lang_detected,
            "confidence": 0.95,
            "is_simulation": True,
            "notes": "Processed via VARAVU Demo STT Engine (No API key needed)",
        }

    def get_provider_status(self) -> Dict[str, Any]:
        return self._status(
            "Demo STT Adapter", True, "offline_demo",
            "Deterministic offline voice transcription engine supporting Tanglish, Hinglish, and English simulations",
        )


class OpenAITranscriptionProvider(STTProviderBase):
    """OpenAI Whisper STT Adapter with safe fallback to DemoSTTProvider."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")

    def transcribe_audio(self, audio_data: bytes, audio_mime: Optional[str] = None, language_hint: Optional[str] = None) -> Dict[str, Any]:
        if not self.api_key:
            return self._demo_fallback(audio_data, audio_mime, language_hint)
        try:
            import io
            from openai import OpenAI

            audio_file = io.BytesIO(audio_data)
            audio_file.name = "audio.wav" if not audio_mime or "wav" in audio_mime else "audio.webm"
            lang_code = language_hint if language_hint in ("ta", "hi", "en") else None
            response = OpenAI(api_key=self.api_key).audio.transcriptions.create(
                model="whisper-1",
                file=audio_file,
                language=lang_code,
                prompt="Indian retail conversation containing English, Tamil, Tanglish, Hindi, or Hinglish product names, numbers, rupees, udhaar, and billing terms.",
            )
            return {
                "transcript": response.text,
                "provider": "openai_whisper",
                "language_detected": language_hint or "auto",
                "confidence": 0.96,
                "is_simulation": False,
            }
        except Exception as exc:
            return self._demo_fallback(audio_data, audio_mime, language_hint, f"OpenAI STT failed ({exc}), fell back to Demo STT")

    def get_provider_status(self) -> Dict[str, Any]:
        active = bool(self.api_key)
        return self._status(
            "OpenAI Whisper", active, "live_api" if active else "unconfigured",
            "Multilingual Whisper STT model with code-mix support",
        )


class WisprVoiceInterfaceProvider(STTProviderBase):
    """Wispr Voice Interface API Adapter with graceful offline fallback."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("WISPR_API_KEY")

    def transcribe_audio(self, audio_data: bytes, audio_mime: Optional[str] = None, language_hint: Optional[str] = None) -> Dict[str, Any]:
        if not self.api_key:
            return self._demo_fallback(audio_data, audio_mime, language_hint, "Wispr API key not configured. Using Demo STT adapter.")

        endpoint = os.getenv("WISPR_API_ENDPOINT", "https://api.wispr.ai/v1/transcribe")
        try:
            import httpx
            with httpx.Client(timeout=10.0) as client:
                res = client.post(
                    endpoint,
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    files={"file": ("audio.wav", audio_data, audio_mime or "audio/wav")},
                )
                if res.status_code == 200:
                    data = res.json()
                    return {
                        "transcript": data.get("text", ""),
                        "provider": "wispr",
                        "confidence": data.get("confidence", 0.95),
                        "is_simulation": False,
                    }
        except Exception:
            pass
        return self._demo_fallback(audio_data, audio_mime, language_hint, "Wispr endpoint unreachable. Using Demo STT adapter.")

    def get_provider_status(self) -> Dict[str, Any]:
        active = bool(self.api_key)
        return self._status(
            "Wispr Voice Interface API", active, "live_api" if active else "unconfigured",
            "Wispr Voice Interface API adapter (placeholder ready for developer key)",
        )


def get_stt_provider() -> STTProviderBase:
    provider_type = os.getenv("STT_PROVIDER", "auto").lower()
    if provider_type == "wispr" and os.getenv("WISPR_API_KEY"):
        return WisprVoiceInterfaceProvider()
    if provider_type == "openai" or (provider_type == "auto" and os.getenv("OPENAI_API_KEY")):
        return OpenAITranscriptionProvider()
    return DemoSTTProvider()
