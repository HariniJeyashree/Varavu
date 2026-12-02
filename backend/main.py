import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base, SessionLocal
from seed_data import seed_database
from routes import (
    auth_routes, voice_routes, dashboard_routes, transaction_routes,
    inventory_routes, customer_routes, expense_routes, insight_routes,
    notification_routes, setting_routes
)

# Ensure database tables and lightweight schema migrations exist, then seed demo business
Base.metadata.create_all(bind=engine)
with engine.begin() as _conn:
    if engine.dialect.name == "sqlite":
        cols = [row[1] for row in _conn.exec_driver_sql("PRAGMA table_info(transaction_items)").fetchall()]
        if "product_name" not in cols:
            _conn.exec_driver_sql("ALTER TABLE transaction_items ADD COLUMN product_name VARCHAR(150)")
_init_db = SessionLocal()
try:
    seed_database(_init_db)
finally:
    _init_db.close()

app = FastAPI(
    title="VARAVU API - AI Business Operating Assistant",
    description="Your Entire Business, Managed by Voice. Multilingual operating layer for Indian micro-enterprises.",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_routes.router)
app.include_router(voice_routes.router)
app.include_router(dashboard_routes.router)
app.include_router(transaction_routes.router)
app.include_router(inventory_routes.router)
app.include_router(customer_routes.router)
app.include_router(expense_routes.router)
app.include_router(insight_routes.router)
app.include_router(notification_routes.router)
app.include_router(setting_routes.router)

@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    has_openai = bool(os.getenv("OPENAI_API_KEY"))
    return {
        "status": "healthy",
        "app": "VARAVU",
        "tagline": "Your Entire Business, Managed by Voice.",
        "version": "1.0.0",
        "ai_mode": "live_api" if has_openai else "demo_mode",
        "database": "connected"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
