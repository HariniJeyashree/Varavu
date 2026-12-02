from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from schemas import DashboardSummaryResponse
from seed_data import DEMO_BUSINESS_ID
from services import AnalyticsService

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)):
    return DashboardSummaryResponse(**AnalyticsService(db, business_id).dashboard_summary())
