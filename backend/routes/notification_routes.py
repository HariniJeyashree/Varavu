from typing import Any, Dict, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from seed_data import DEMO_BUSINESS_ID
from services import AnalyticsService

router = APIRouter(prefix="/api/notifications", tags=["Notifications & Smart Alerts"])


@router.get("")
def get_smart_alerts(business_id: str = DEMO_BUSINESS_ID, db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    return AnalyticsService(db, business_id).smart_alerts()
