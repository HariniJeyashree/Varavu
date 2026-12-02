from fastapi.testclient import TestClient
from main import app
from seed_data import DEMO_BUSINESS_ID


def run_tests():
    print("=== STARTING VARAVU SYSTEM VERIFICATION ===", flush=True)

    with TestClient(app) as client:
        # 1. Health check
        r = client.get("/health")
        assert r.status_code == 200, f"Health check failed: {r.text}"
        print(f"✓ 1. Health Check: {r.json()['status']} ({r.json()['ai_mode']})", flush=True)

        # 2. Dashboard summary
        r = client.get(f"/api/dashboard/summary?business_id={DEMO_BUSINESS_ID}")
        assert r.status_code == 200, f"Dashboard failed: {r.text}"
        summary = r.json()
        assert summary["today_sales"] > 0
        print(f"✓ 2. Dashboard Summary: Sales=₹{summary['today_sales']}, Expenses=₹{summary['today_expenses']}, Profit=₹{summary['estimated_profit']}", flush=True)

        # 3. Voice Process (Tanglish Sale)
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.",
            "language_hint": "ta",
        })
        assert r.status_code == 200, f"Voice process failed: {r.text}"
        v_res = r.json()
        assert len(v_res["items"]) == 2 and v_res["total_amount"] == 350.0
        print(f"✓ 3. Voice Intent (Tanglish): Intent={v_res['intent']}, Total=₹{v_res['total_amount']}", flush=True)

        # 3b. Voice Process (Spoken number words + UPI detection)
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "I sold two tea and three coffee via upi",
            "language_hint": "en",
        })
        assert r.status_code == 200
        v_words = r.json()
        assert v_words["total_amount"] == 65.0 and v_words["payment_method"] == "upi", f"Unexpected: {v_words}"
        print(f"✓ 3b. Spoken Number Words + UPI Extraction: Total=₹{v_words['total_amount']}, Method={v_words['payment_method']}", flush=True)

        # 3c. Voice Process (Exact Tamil native-script multi-item + unlisted items)
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "இங்க பாரு நான் அன்னைக்கு வந்து 30 காபி அப்புறமா அது 20 டீ. அப்புறம் ரெண்டு பஜ்ஜி ஒரு போண்டா 100 சம்சா வந்து சேல் பண்ணியிருக்கேன். இது எல்லாத்தையும் நீ வந்து ஆட் பண்ணிவிடு.",
            "language_hint": "ta",
        })
        assert r.status_code == 200
        v_ta = r.json()
        names = {it["product_name"]: it["quantity"] for it in v_ta["items"]}
        assert names.get("Coffee") == 30.0 and names.get("Tea") == 20.0, f"Missing catalog items: {v_ta}"
        assert names.get("Bajji") == 2.0 and names.get("Bonda") == 1.0 and names.get("Samosa") == 100.0, f"Missing unlisted items: {v_ta}"
        assert v_ta["total_amount"] == 650.0, f"Expected 650.0, got {v_ta['total_amount']}"
        print(f"✓ 3c. Tamil Native-Script Multi-Item Extraction: Items={len(v_ta['items'])}, Catalog Total=₹{v_ta['total_amount']}", flush=True)

        # 3d. Voice Process (Exact screenshot: 200 டீ 30 காஃபி அண்ட் 120 பிஸ்கட் + EB expense + All 9 Samples)
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "200 டீ 30 காஃபி அண்ட் 120 பிஸ்கட் பேக்கெட்டை சேல் பண்ணியிருக்கேன்.",
            "language_hint": "ta",
        })
        assert r.status_code == 200
        v_kaafi = r.json()
        assert v_kaafi["total_amount"] == 3650.0 and len(v_kaafi["items"]) == 3, f"Expected 3650/3 items, got {v_kaafi}"
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "EB bill 1200 paid",
            "language_hint": "en",
        })
        assert r.status_code == 200 and r.json()["intent"] == "record_expense" and r.json()["expense_category"] == "electricity"
        samples = client.get("/api/voice/samples").json()
        for smp in samples:
            sr = client.post("/api/voice/process", json={"business_id": DEMO_BUSINESS_ID, "transcript": smp["transcript"]})
            assert sr.status_code == 200, f"Sample failed: {smp}"
        r = client.post("/api/insights/query", json={"business_id": DEMO_BUSINESS_ID, "question": "இன்னைக்கு எவ்வளவு சேல் ஆச்சு?"})
        assert r.status_code == 200 and r.json()["metric"] == "Sales Revenue"
        print(f"✓ 3d. Offline Zero-API Sweep: காஃபி/டீ/பிஸ்கட்=₹{v_kaafi['total_amount']}, EB Expense, {len(samples)} Samples & Tamil Q&A OK", flush=True)

        # 4. Voice Confirm Sale & Reversal
        r = client.post("/api/voice/confirm", json={
            "business_id": DEMO_BUSINESS_ID,
            "intent": v_res["intent"],
            "items": v_res["items"],
            "total_amount": v_res["total_amount"],
            "amount_paid": 500.0,
            "amount_due": 0.0,
            "payment_method": "cash",
            "original_transcript": v_res["original_transcript"],
        })
        assert r.status_code == 200, f"Voice confirm failed: {r.text}"
        tx_id = r.json()["entity_id"]
        print(f"✓ 4. Voice Confirm Sale: {r.json()['message']}", flush=True)

        r = client.post(f"/api/transactions/{tx_id}/reverse")
        assert r.status_code == 200, f"Reverse failed: {r.text}"
        print(f"✓ 5. Transaction Reversed: {r.json()['message']}", flush=True)

        # 6. Voice Credit (Udhaar): amount_received=0, amount_due=350
        r = client.post("/api/voice/process", json={
            "business_id": DEMO_BUSINESS_ID,
            "transcript": "Kumar 350 rupees udhaar vangittu porar.",
            "language_hint": "ta",
        })
        assert r.status_code == 200
        v_credit = r.json()
        assert v_credit["amount_received"] == 0.0 and v_credit["amount_due"] == 350.0
        print(f"✓ 6. Voice Credit Extraction: Customer={v_credit['customer_name']}, Due=₹{v_credit['amount_due']}", flush=True)

        # 7. Voice Confirm Credit & Payment
        r = client.post("/api/voice/confirm", json={
            "business_id": DEMO_BUSINESS_ID, "intent": "record_credit", "items": [],
            "total_amount": 350.0, "amount_paid": 0.0, "amount_due": 350.0,
            "payment_method": "credit", "customer_name": "Kumar",
            "original_transcript": "Kumar 350 rupees udhaar vangittu porar.",
        })
        assert r.status_code == 200
        r = client.post("/api/voice/confirm", json={
            "business_id": DEMO_BUSINESS_ID, "intent": "record_payment", "items": [],
            "total_amount": 200.0, "amount_paid": 200.0, "amount_due": 0.0,
            "payment_method": "cash", "customer_name": "Kumar",
            "original_transcript": "Kumar paid 200",
        })
        assert r.status_code == 200
        print(f"✓ 7. Credit & Payment Sync: {r.json()['message']}", flush=True)

        # 8. Dynamic Business Q&A checks live payment
        r = client.post("/api/insights/query", json={
            "business_id": DEMO_BUSINESS_ID,
            "question": "How much did Kumar pay today?",
        })
        assert r.status_code == 200
        ans = r.json()
        assert ans["value"] == 200.0, f"Expected dynamic 200.0, got {ans}"
        print(f"✓ 8. Dynamic Business Memory Q&A: '{ans['answer']}'", flush=True)

        # 9. Onboarding + Dynamic Inventory + Voice Match + Restock + Expenses + Insights
        r = client.post("/api/auth/onboarding", json={
            "business_name": "Lakshmi Bakery", "business_type": "Street Vendor",
            "owner_name": "Lakshmi", "preferred_language": "Tamil",
        })
        assert r.status_code == 200
        new_biz_id = r.json()["id"]
        r = client.post(f"/api/inventory?business_id={new_biz_id}", json={
            "name": "Samosa", "category": "Snacks", "selling_price": 12.0,
            "purchase_price": 7.0, "current_stock": 25.0, "low_stock_threshold": 5.0, "unit": "piece",
        })
        assert r.status_code == 200
        samosa_id = r.json()["id"]
        r = client.post("/api/voice/process", json={
            "business_id": new_biz_id, "transcript": "Sold 5 samosa cash 60", "language_hint": "en",
        })
        assert r.status_code == 200 and len(r.json()["items"]) == 1 and r.json()["total_amount"] == 60.0
        r = client.post(f"/api/inventory/{samosa_id}/restock", json={"quantity": 10, "purchase_price": 7.0})
        assert r.status_code == 200
        r = client.post(f"/api/expenses?business_id={new_biz_id}", json={
            "category": "transport", "amount": 150.0, "description": "Van", "payment_method": "cash",
        })
        assert r.status_code == 200
        exp_id = r.json()["id"]
        r = client.delete(f"/api/expenses/{exp_id}")
        assert r.status_code == 200
        r = client.get(f"/api/insights/report?business_id={new_biz_id}")
        assert r.status_code == 200
        print("✓ 9. Multi-Business Onboarding + Dynamic Product Voice Match + Expenses + Restock OK", flush=True)

        # 10. Reminder URL Encoding, Alerts, Export, Settings Update & Reset Demo
        r = client.get("/api/customers/cust-ravi/reminder?lang=Tamil")
        assert r.status_code == 200 and "%20" in (r.json()["whatsapp_url"] or "")
        r = client.get(f"/api/notifications?business_id={DEMO_BUSINESS_ID}")
        assert r.status_code == 200 and len(r.json()) > 0
        r = client.get(f"/api/settings/export?business_id={DEMO_BUSINESS_ID}")
        assert r.status_code == 200 and r.json()["products_count"] >= 8
        r = client.post("/api/settings/reset-demo")
        assert r.status_code == 200
        print("✓ 10. Reminder URL Encoding, Alerts, Export & Reset Demo OK", flush=True)

    print("\nALL 10 VERIFICATION WORKFLOWS PASSED WITH 100% SUCCESS!", flush=True)


if __name__ == "__main__":
    run_tests()
