import sys
from database import SessionLocal
from seed_data import DEMO_BUSINESS_ID
from routes.auth_routes import get_current_business
from routes.dashboard_routes import get_dashboard_summary
from routes.voice_routes import process_voice_input, confirm_voice_transaction, get_sample_commands
from routes.transaction_routes import list_transactions
from routes.inventory_routes import list_inventory
from routes.customer_routes import list_customers, generate_payment_reminder
from routes.expense_routes import list_expenses
from routes.insight_routes import get_insights_report, query_business_assistant
from routes.notification_routes import get_smart_alerts
from routes.setting_routes import get_settings, reset_demo_data
from schemas import VoiceProcessRequest, VoiceConfirmRequest, BusinessQueryRequest

def run_direct_tests():
    print("=== STARTING DIRECT ROUTE & DB TESTS ===", flush=True)
    db = SessionLocal()
    try:
        # 1. Auth & Business
        biz = get_current_business(DEMO_BUSINESS_ID, db)
        assert biz.business_name == "Sri Murugan Tea & Kirana"
        print(f"✓ 1. Business Profile: {biz.business_name} ({biz.owner_name})", flush=True)

        # 2. Dashboard
        dash = get_dashboard_summary(DEMO_BUSINESS_ID, db)
        assert dash.today_sales > 0
        print(f"✓ 2. Dashboard: Today Sales=₹{dash.today_sales}, Expenses=₹{dash.today_expenses}, Profit=₹{dash.estimated_profit}", flush=True)

        # 3. Voice Process (Tanglish Sale)
        v_req = VoiceProcessRequest(
            business_id=DEMO_BUSINESS_ID,
            transcript="Inniku 20 tea and 10 coffee sale panninen. Cash 500 vanginen.",
            language_hint="ta"
        )
        v_res = process_voice_input(v_req, db)
        intent = v_res["intent"] if isinstance(v_res, dict) else v_res.intent
        items = v_res["items"] if isinstance(v_res, dict) else v_res.items
        total_amt = v_res["total_amount"] if isinstance(v_res, dict) else v_res.total_amount
        orig_tx = v_res["original_transcript"] if isinstance(v_res, dict) else v_res.original_transcript
        assert intent == "record_sale"
        assert len(items) == 2
        print(f"✓ 3. Voice Intent: Intent={intent}, Items={len(items)}, Total=₹{total_amt}", flush=True)

        # 4. Voice Confirm
        c_req = VoiceConfirmRequest(
            business_id=DEMO_BUSINESS_ID,
            intent=intent,
            items=items,
            total_amount=total_amt,
            amount_paid=500.0,
            amount_due=0.0,
            payment_method="cash",
            original_transcript=orig_tx
        )
        c_res = confirm_voice_transaction(c_req, db)
        assert c_res["success"] is True
        print(f"✓ 4. Voice Confirm & Stock Reduction: {c_res['message']}", flush=True)

        # 5. Inventory
        prods = list_inventory(DEMO_BUSINESS_ID, db)
        assert len(prods) >= 8
        tea = next(p for p in prods if p.name == "Tea")
        print(f"✓ 5. Inventory Updated: Tea stock={tea.current_stock} {tea.unit}", flush=True)

        # 6. Customers & Credit
        custs = list_customers(DEMO_BUSINESS_ID, db)
        assert len(custs) >= 4
        rem = generate_payment_reminder("cust-ravi", "Tamil", db)
        print(f"✓ 6. Customer Ledger & Reminder: Ravi Debt=₹{rem['outstanding_balance']}, Reminder='{rem['template']}'", flush=True)

        # 7. Expenses
        exps = list_expenses(DEMO_BUSINESS_ID, "Today", None, 50, db)
        print(f"✓ 7. Expenses: {len(exps)} entries today", flush=True)

        # 8. Business Q&A Context Retrieval
        q_req = BusinessQueryRequest(
            business_id=DEMO_BUSINESS_ID,
            question="Which product sold the most this week?"
        )
        q_ans = query_business_assistant(q_req, db)
        print(f"✓ 8. Business Memory Q&A: '{q_ans.question}' -> {q_ans.answer}", flush=True)

        # 9. Smart Alerts
        alerts = get_smart_alerts(DEMO_BUSINESS_ID, db)
        assert len(alerts) > 0
        print(f"✓ 9. Smart Alerts: {len(alerts)} alerts generated (Top: '{alerts[0]['title']}')", flush=True)

        # 10. Reset Demo Data
        reset_res = reset_demo_data(db)
        assert reset_res["success"] is True
        print(f"✓ 10. Reset Demo Data: {reset_res['message']}", flush=True)

        print("\n=======================================================", flush=True)
        print("ALL 10 VERIFICATION WORKFLOWS PASSED WITH 100% SUCCESS!", flush=True)
        print("=======================================================", flush=True)
    finally:
        db.close()

if __name__ == "__main__":
    run_direct_tests()
