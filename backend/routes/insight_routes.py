from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ai.business_memory import BusinessMemory
from database import get_db
from schemas import BusinessQueryRequest, BusinessQueryResponse
from seed_data import DEMO_BUSINESS_ID
from services import AnalyticsService

router = APIRouter(prefix="/api/insights", tags=["Business Insights & Reports"])


@router.get("/report")
def get_insights_report(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    return AnalyticsService(db, business_id).insights_report()


@router.post("/query", response_model=BusinessQueryResponse)
def query_business_assistant(req: BusinessQueryRequest, db: Session = Depends(get_db)):
    context = AnalyticsService(db, req.business_id).build_context()
    return BusinessQueryResponse(**BusinessMemory.answer_question(req.question.lower(), context))
