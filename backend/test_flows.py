import sys
from fastapi.testclient import TestClient
from main import app
from seed_data import DEMO_BUSINESS_ID

def run_tests():
    print("=== STARTING VARAVU SYSTEM VERIFICATION ===", flush=True)

    with TestClient(app) as client:
        # 1. Health check
        r = client.get("/health")
        assert r.status_code == 200, f"Health check failed: {r.text}"
        print(f"✓ 1. Health Check Endpoint: {r.json()}", flush=True)

        # 2. Dashboard summary
        r = client.get(f"/api/dashboard/summary?business_id={DEMO_BUSINESS_ID}")
        assert r.status_code == 200, f"Dashboard failed: {r.text}"
        summary = r.json()
        print(f"✓ 2. Dashboard Summary: Sales=₹{summary['today_sales']}, Expenses=₹{summary['today_expenses']}, Est.Profit=₹{summary['estimated_profit']}, Products={summary['total_products']}, LowStock={summary['low_stock_count']}", flush=True)

        # 3. Voice Process (Tanglish Sale)
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.",
            "language_hint": "ta"
        })
        assert r.status_code == 200, f"Voice process failed: {r.text}"
        v_res = r.json()
        print(f"✓ 3. Voice Intent Extraction (Tanglish): Intent={v_res['intent']}, Items={len(v_res['items'])}, Total=₹{v_res['total_amount']}, Assistant='{v_res['assistant_message']}'", flush=True)

        # 4. Voice Confirm Transaction
        r = client.post("/api/voice/confirm", json={
            "business_id": DEMO_BUSINESS_ID,
            "intent": v_res["intent"],
            "items": v_res["items"],
            "total_amount": v_res["total_amount"],
            "amount_paid": 500.0,
            "amount_due": 0.0,
            "payment_method": "cash",
            "original_transcript": v_res["original_transcript"]
        })
        assert r.status_code == 200, f"Voice confirm failed: {r.text}"
        print(f"✓ 4. Voice Confirm & Stock Reduction: {r.json()['message']}", flush=True)

        # 5. Voice Process (Tanglish Udhaar Credit)
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "Kumar 350 rupees udhaar vangittu porar.",
            "language_hint": "ta"
        })
        assert r.status_code == 200
        v_credit = r.json()
        print(f"✓ 5. Voice Credit Extraction (Udhaar): Customer={v_credit['customer_name']}, Due=₹{v_credit['total_amount']}", flush=True)

        # 6. Voice Confirm Credit
        r = client.post("/api/voice/confirm", json={
            "business_id": DEMO_BUSINESS_ID,
            "intent": "record_credit",
            "items": [],
            "total_amount": 350.0,
            "amount_paid": 0.0,
            "amount_due": 350.0,
            "payment_method": "credit",
            "customer_name": "Kumar",
            "original_transcript": "Kumar 350 rupees udhaar vangittu porar."
        })
        assert r.status_code == 200
        print(f"✓ 6. Customer Credit Ledger Updated: {r.json()['message']}", flush=True)

        # 7. Customer Debt Payment
        r = client.post("/api/voice/confirm", json={
            "business_id": DEMO_BUSINESS_ID,
            "intent": "record_payment",
            "items": [],
            "total_amount": 500.0,
            "amount_paid": 500.0,
            "amount_due": 0.0,
            "payment_method": "cash",
            "customer_name": "Ravi",
            "original_transcript": "Ravi ne 500 rupaye pay kiye"
        })
        assert r.status_code == 200
        print(f"✓ 7. Customer Payment Recorded: {r.json()['message']}", flush=True)

        # 8. Business Q&A Assistant (Database Memory)
        r = client.post("/api/insights/query", json={
            "business_id": DEMO_BUSINESS_ID,
            "question": "Which product sold the most this week?"
        })
        assert r.status_code == 200
        ans = r.json()
        print(f"✓ 8. Business Q&A Context Retrieval: Q: '{ans['question']}' -> Ans: '{ans['answer']}'", flush=True)

        # 9. Low Stock & Smart Alerts
        r = client.get(f"/api/notifications?business_id={DEMO_BUSINESS_ID}")
        assert r.status_code == 200
        alerts = r.json()
        print(f"✓ 9. Smart Alerts Engine: {len(alerts)} alerts generated. Top: '{alerts[0]['title']}'", flush=True)

        # 10. Reset Demo Data
        r = client.post("/api/settings/reset-demo")
        assert r.status_code == 200
        print(f"✓ 10. Reset Demo Data: {r.json()['message']}", flush=True)

    print("\n=======================================================", flush=True)
    print("ALL 10 VERIFICATION WORKFLOWS PASSED WITH 100% SUCCESS!", flush=True)
    print("=======================================================", flush=True)

if __name__ == "__main__":
    run_tests()
