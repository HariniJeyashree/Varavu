import base64
import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ai.llm_provider import get_llm_provider
from ai.stt_provider import get_stt_provider
from database import get_db
from models import Expense
from schemas import VoiceConfirmRequest, VoiceProcessRequest, VoiceProcessResponse
from services import AnalyticsService, LedgerService

router = APIRouter(prefix="/api/voice", tags=["AI Voice Assistant"])

SAMPLE_COMMANDS = [
    {"id": "sample-ta-sale", "language": "Tamil", "style": "Tanglish code-mixed",
     "transcript": "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.",
     "category": "Sale", "description": "20 Tea + 10 Coffee, Cash ₹500 received"},
    {"id": "sample-ta-credit", "language": "Tamil", "style": "Tanglish code-mixed",
     "transcript": "Kumar 350 rupees udhaar vangittu porar.",
     "category": "Credit (Udhaar)", "description": "₹350 credit sale for Kumar"},
    {"id": "sample-ta-expense", "language": "Tamil", "style": "Tanglish code-mixed",
     "transcript": "Morning auto transport fare 250 rupees kuduthen.",
     "category": "Expense", "description": "₹250 transport expense"},
    {"id": "sample-ta-query", "language": "Tamil", "style": "Tanglish code-mixed",
     "transcript": "Inniku evvalo sale aachu?",
     "category": "Business Q&A", "description": "How much did I sell today?"},
    {"id": "sample-hi-sale", "language": "Hindi", "style": "Hinglish code-mixed",
     "transcript": "Aaj 20 tea and 10 coffee sell kiye. Cash 500 mila.",
     "category": "Sale", "description": "20 Tea + 10 Coffee, Cash ₹500 received"},
    {"id": "sample-hi-payment", "language": "Hindi", "style": "Hinglish code-mixed",
     "transcript": "Ravi ne 500 rupaye cash pay kiye.",
     "category": "Customer Payment", "description": "Ravi paid ₹500 against his credit balance"},
    {"id": "sample-hi-query", "language": "Hindi", "style": "Hinglish code-mixed",
     "transcript": "Milk ka stock kitna kammi hai?",
     "category": "Business Q&A", "description": "What is the milk stock level?"},
    {"id": "sample-en-query-top", "language": "English", "style": "Standard",
     "transcript": "Which product sold the most this week?",
     "category": "Business Q&A", "description": "Identifies top product based on week's data"},
    {"id": "sample-en-restock", "language": "English", "style": "Standard",
     "transcript": "What should I restock right now?",
     "category": "Inventory Intelligence", "description": "Ranks low stock items by safety threshold"},
]


@router.get("/samples")
def get_sample_commands():
    return SAMPLE_COMMANDS


@router.post("/process", response_model=VoiceProcessResponse)
def process_voice_input(req: VoiceProcessRequest, db: Session = Depends(get_db)):
    transcript = req.transcript
    if req.audio_base64 and not transcript:
        try:
            audio_bytes = base64.b64decode(req.audio_base64)
            transcript = get_stt_provider().transcribe_audio(audio_bytes, req.audio_mime, req.language_hint).get("transcript", "")
        except Exception:
            transcript = ""

    if not transcript or not transcript.strip():
        transcript = "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen."

    context = AnalyticsService(db, req.business_id).build_context()
    return get_llm_provider().extract_intent(transcript, context, req.language_hint)


@router.post("/confirm")
def confirm_voice_transaction(req: VoiceConfirmRequest, db: Session = Depends(get_db)):
    svc = LedgerService(db, req.business_id)
    biz = svc.ensure_business()
    svc.business_id = biz.id

    if req.intent == "record_expense":
        cat = req.expense_category or "other"
        exp = Expense(
            id=str(uuid.uuid4()), business_id=biz.id, category=cat,
            amount=req.total_amount,
            description=req.expense_description or f"Voice expense: {req.original_transcript or ''}",
            payment_method=req.payment_method or "cash", created_at=svc.now(),
        )
        db.add(exp)
        svc.log_audit("EXPENSE_CREATED", "Expense", exp.id, f"Voice recorded expense of ₹{req.total_amount} under {cat}")
        db.commit()
        return {"success": True, "message": f"Saved expense of ₹{int(req.total_amount)} to {cat.replace('_', ' ').title()}!", "entity_id": exp.id}

    if req.intent == "record_payment":
        tx, customer = svc.record_customer_payment(
            amount=req.total_amount, payment_method=req.payment_method,
            customer_id=req.customer_id, customer_name=req.customer_name,
            notes=f"Voice customer payment: {req.original_transcript or ''}",
            source="voice", original_transcript=req.original_transcript,
        )
        c_label = customer.name if customer else "customer"
        return {"success": True, "message": f"Payment of ₹{int(req.total_amount)} received from {c_label} recorded successfully!", "entity_id": tx.id}

    tx_type = "credit_sale" if (req.amount_due > 0 or req.payment_method == "credit") else "sale"
    tx = svc.record_transaction(
        tx_type=tx_type, total_amount=req.total_amount, payment_method=req.payment_method,
        amount_paid=req.amount_paid, amount_due=req.amount_due, items=req.items,
        customer_id=req.customer_id, customer_name=req.customer_name,
        notes=req.notes or f"Voice sale: {req.original_transcript or ''}",
        source="voice", original_transcript=req.original_transcript,
    )
    return {"success": True, "message": f"Saved to today's ledger (₹{int(req.total_amount)})", "entity_id": tx.id}
