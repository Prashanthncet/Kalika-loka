"""Inference microservice: IndicTrans2 (translation, both directions), faster-whisper + optional
IndicConformer (speech-to-text), Kokoro (English TTS) with Piper as the fallback voice.

Heavy models stay isolated from the product API. Every capability loads lazily and reports
honestly in /health; a missing dependency or model returns 503 (never a fake result).
Audio is processed in a temp file that is always deleted; it is never logged or kept.
"""
from __future__ import annotations

import hmac
import importlib.util
import io
import math
import os
import subprocess
import tempfile
import threading
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field

TOKEN = os.getenv("AI_SERVICE_TOKEN", "")
# IndicTrans2 ships one checkpoint per direction (model cards on Hugging Face).
TRANSLATE_MODELS = {
    "indic-en": os.getenv("INDICTRANS2_MODEL", "ai4bharat/indictrans2-indic-en-dist-200M"),
    "en-indic": os.getenv("INDICTRANS2_MODEL_EN_INDIC", "ai4bharat/indictrans2-en-indic-dist-200M"),
}
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "base")
WHISPER_COMPUTE = os.getenv("WHISPER_COMPUTE", "int8")
DEVICE = os.getenv("DEVICE", "cpu")  # "cuda" if a GPU is available
# Whisper is weak on Kannada. IndicConformer is better but gated on Hugging Face (accept the terms, then log in).
INDIC_CONFORMER = os.getenv("INDIC_CONFORMER_MODEL", "")  # e.g. ai4bharat/indic-conformer-600m-multilingual
KOKORO_ENABLED = os.getenv("KOKORO", "1") == "1"
KOKORO_VOICE = os.getenv("KOKORO_VOICE", "af_heart")  # American English voice used in the Kokoro README
PIPER_VOICE_EN = os.getenv("PIPER_VOICE_EN", "")  # optional fallback: path to an .onnx voice
PIPER_VOICE_KN = os.getenv("PIPER_VOICE_KN", "")  # optional; no Kannada voice is bundled
MAX_AUDIO_SECONDS = 90

app = FastAPI(title="Akshara Loka AI service", version="0.2.0")
_lock = threading.Lock()
_cache: dict[str, object] = {}


def auth(x_service_token: str | None = Header(default=None)) -> None:
    if TOKEN and not hmac.compare_digest(x_service_token or "", TOKEN):
        raise HTTPException(401, "invalid service token")


def has(*mods: str) -> bool:
    return all(importlib.util.find_spec(m) is not None for m in mods)


def unavailable(what: str, hint: str) -> HTTPException:
    return HTTPException(503, f"{what} unavailable: {hint}")


@app.get("/health")
def health() -> dict[str, str]:
    piper_ok = bool(PIPER_VOICE_EN) and Path(PIPER_VOICE_EN).exists()
    kokoro_ok = KOKORO_ENABLED and has("kokoro", "soundfile")
    stt = "ready" if has("faster_whisper") else "missing dependencies (faster-whisper)"
    stt += f"; Kannada via {INDIC_CONFORMER}" if INDIC_CONFORMER else "; Kannada via Whisper (set INDIC_CONFORMER_MODEL for better accuracy)"
    if kokoro_ok:
        tts = "ready (Kokoro English)"
    elif piper_ok:
        tts = "ready (Piper)"
    else:
        tts = "not configured (pip install kokoro soundfile + espeak-ng, or set PIPER_VOICE_EN)"
    return {
        "translate": "ready" if has("torch", "transformers", "IndicTransToolkit") else "missing dependencies (requirements-models.txt)",
        "stt": stt,
        "tts": tts,
    }


# ---------- Translation: IndicTrans2 (Kannada <-> English) ----------
class TranslateIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    src: str = "kan_Knda"
    tgt: str = "eng_Latn"


def _translator(direction: str):
    key = f"tr:{direction}"
    with _lock:
        if key not in _cache:
            if not has("torch", "transformers", "IndicTransToolkit"):
                raise unavailable("IndicTrans2", "install requirements-models.txt")
            from IndicTransToolkit.processor import IndicProcessor
            from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

            # trust_remote_code is required by the official AI4Bharat checkpoints: review the model repo before first use.
            name = TRANSLATE_MODELS[direction]
            tok = AutoTokenizer.from_pretrained(name, trust_remote_code=True)
            model = AutoModelForSeq2SeqLM.from_pretrained(name, trust_remote_code=True).to(DEVICE).eval()
            _cache[key] = (tok, model, IndicProcessor(inference=True))
        return _cache[key]


@app.post("/translate", dependencies=[Depends(auth)])
def translate(body: TranslateIn) -> dict[str, str]:
    if body.src == "eng_Latn" and body.tgt != "eng_Latn":
        direction = "en-indic"
    elif body.tgt == "eng_Latn" and body.src != "eng_Latn":
        direction = "indic-en"
    else:
        raise HTTPException(400, "one side must be English (eng_Latn) and the other an Indic language")
    tok, model, ip = _translator(direction)  # raises 503 when dependencies are missing
    import torch

    batch = ip.preprocess_batch([body.text], src_lang=body.src, tgt_lang=body.tgt)
    inputs = tok(batch, truncation=True, padding="longest", return_tensors="pt").to(DEVICE)
    with torch.no_grad():
        out = model.generate(**inputs, num_beams=5, num_return_sequences=1, max_length=256)
    decoded = tok.batch_decode(out, skip_special_tokens=True, clean_up_tokenization_spaces=True)
    return {"translation": ip.postprocess_batch(decoded, lang=body.tgt)[0]}


# ---------- Speech-to-text: faster-whisper (+ IndicConformer for Kannada) ----------
def _whisper():
    with _lock:
        if "stt" not in _cache:
            if not has("faster_whisper"):
                raise unavailable("Speech recognition", "pip install faster-whisper")
            from faster_whisper import WhisperModel

            _cache["stt"] = WhisperModel(WHISPER_MODEL, device=DEVICE, compute_type=WHISPER_COMPUTE)
        return _cache["stt"]


def _conformer():
    with _lock:
        if "conf" not in _cache:
            if not has("torch", "transformers"):
                raise unavailable("IndicConformer", "install requirements-models.txt")
            from transformers import AutoModel

            # Gated model + trust_remote_code: needs the licence accepted on Hugging Face and a local login.
            _cache["conf"] = AutoModel.from_pretrained(INDIC_CONFORMER, trust_remote_code=True)
        return _cache["conf"]


def _transcribe_kannada_conformer(path: str) -> dict:
    import torch
    from faster_whisper.audio import decode_audio  # PyAV decode to 16 kHz mono; already a faster-whisper dependency

    audio = decode_audio(path, sampling_rate=16000)
    seconds = len(audio) / 16000
    if seconds > MAX_AUDIO_SECONDS:
        raise HTTPException(413, "recording is too long")
    wav = torch.from_numpy(audio).unsqueeze(0)
    text = _conformer()(wav, "kn", "ctc")  # CTC decoding with the language code, per the model card
    return {"text": str(text).strip(), "language": "kn", "duration": round(seconds, 2), "confidence": None}


@app.post("/transcribe", dependencies=[Depends(auth)])
async def transcribe(file: UploadFile = File(...), language: str = Form("en")) -> dict:
    if language not in ("en", "kn", "te", "hi"):
        raise HTTPException(400, "language must be one of en, kn, te, hi")
    use_conformer = language == "kn" and bool(INDIC_CONFORMER)
    model = None if use_conformer else _whisper()
    data = await file.read()
    if not data or len(data) > 6 * 1024 * 1024:
        raise HTTPException(413, "audio empty or too large")
    suffix = Path(file.filename or "a.webm").suffix or ".webm"
    path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as f:
            f.write(data)
            path = f.name
        if use_conformer:
            return _transcribe_kannada_conformer(path)
        # vad_filter runs the bundled Silero VAD (faster-whisper README): silence is dropped so Whisper cannot hallucinate on it.
        segments, info = model.transcribe(
            path, language=language, vad_filter=True, vad_parameters={"min_silence_duration_ms": 500}, beam_size=5
        )
        if info.duration > MAX_AUDIO_SECONDS:
            raise HTTPException(413, "recording is too long")
        segs = list(segments)
        text = " ".join(s.text.strip() for s in segs).strip()
        conf = round(sum(math.exp(s.avg_logprob) for s in segs) / len(segs), 3) if segs else None
        return {"text": text, "language": info.language, "duration": round(info.duration, 2), "confidence": conf}
    finally:
        if path:
            try:
                os.remove(path)
            except OSError:
                pass


# ---------- Text-to-speech: Kokoro (English), Piper fallback ----------
class TtsIn(BaseModel):
    text: str = Field(min_length=1, max_length=300)
    lang: str = "en"
    voice: str | None = Field(default=None, pattern=r"^a[fm]_[a-z]+$")  # Kokoro voice id, e.g. af_bella


def _kokoro():
    with _lock:
        if "kokoro" not in _cache:
            from kokoro import KPipeline

            _cache["kokoro"] = KPipeline(lang_code="a")  # 'a' = American English; needs espeak-ng installed on the system
        return _cache["kokoro"]


def _kokoro_wav(text: str, voice: str) -> bytes:
    import numpy as np
    import soundfile as sf

    chunks = [np.asarray(audio) for _, _, audio in _kokoro()(text, voice=voice, speed=0.95)]
    if not chunks:
        raise RuntimeError("no audio")
    buf = io.BytesIO()
    sf.write(buf, np.concatenate(chunks), 24000, format="WAV")  # Kokoro outputs 24 kHz
    return buf.getvalue()


@app.post("/tts", dependencies=[Depends(auth)])
def tts(body: TtsIn) -> Response:
    if body.lang == "en" and KOKORO_ENABLED and has("kokoro", "soundfile"):
        try:
            return Response(_kokoro_wav(body.text, body.voice or KOKORO_VOICE), media_type="audio/wav")
        except Exception:  # e.g. espeak-ng missing: fall through to Piper instead of failing the lesson
            pass
    voice = PIPER_VOICE_KN if body.lang == "kn" else ("" if body.lang != "en" else PIPER_VOICE_EN)
    if not voice or not Path(voice).exists():
        hint = (
            "no voice for this language is configured; the app falls back to the browser voice"
            if body.lang != "en"
            else "pip install kokoro soundfile and install espeak-ng, or set PIPER_VOICE_EN"
        )
        raise unavailable("Text-to-speech", hint)
    out = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as f:
            out = f.name
        subprocess.run(
            ["piper", "--model", voice, "--output_file", out],
            input=body.text.encode("utf-8"),
            check=True,
            timeout=30,
            capture_output=True,
        )
        return Response(Path(out).read_bytes(), media_type="audio/wav")
    except FileNotFoundError:
        raise unavailable("Text-to-speech", "the 'piper' executable is not installed")
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
        raise HTTPException(502, "text-to-speech failed")
    finally:
        if out:
            try:
                os.remove(out)
            except OSError:
                pass
