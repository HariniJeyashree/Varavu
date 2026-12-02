from typing import Any, Dict, List


def _prioritize_low_stock(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Recursively sort low-stock products by largest deficit below threshold."""
    if len(items) <= 1:
        return items
    pivot = items[0]
    p_def = pivot.get("low_stock_threshold", 0) - pivot.get("current_stock", 0)
    higher = [x for x in items[1:] if (x.get("low_stock_threshold", 0) - x.get("current_stock", 0)) >= p_def]
    lower = [x for x in items[1:] if (x.get("low_stock_threshold", 0) - x.get("current_stock", 0)) < p_def]
    return _prioritize_low_stock(higher) + [pivot] + _prioritize_low_stock(lower)


class BusinessMemory:
    """Context Retrieval & Business Intelligence Engine backed by live ledger data."""

    @classmethod
    def answer_question(cls, question_lower: str, context: Dict[str, Any]) -> Dict[str, Any]:
        products = context.get("products", [])
        customers = context.get("customers", [])
        today_sales = float(context.get("today_sales", 0.0))
        today_expenses = float(context.get("today_expenses", 0.0))
        cash_received = float(context.get("cash_received", 0.0))
        pending_credit = float(context.get("pending_credit", 0.0))
        top_products = context.get("week_top_products") or context.get("top_products") or []
        ledger_entries = context.get("today_credit_ledger", [])
        expense_items = context.get("today_expense_items", [])
        growth_pct = context.get("sales_growth_pct", 0.0)

        # 1. Customer payment / balance inquiry
        for cust in customers:
            if cust["name"].lower() in question_lower and any(w in question_lower for w in ["pay", "kuduthan", "diye", "paid", "balance", "udhaar"]):
                paid_today = sum(
                    e["amount"] for e in ledger_entries
                    if e["customer_id"] == cust["id"] and e["entry_type"] == "payment_received"
                )
                credit_today = sum(
                    e["amount"] for e in ledger_entries
                    if e["customer_id"] == cust["id"] and e["entry_type"] == "credit_given"
                )
                bal = int(cust["outstanding_balance"])
                if paid_today > 0:
                    ans = f"{cust['name']} paid ₹{int(paid_today):,} today. Remaining outstanding balance is ₹{bal:,}."
                elif credit_today > 0:
                    ans = f"{cust['name']} has not made a payment today. He took ₹{int(credit_today):,} on credit, bringing total balance to ₹{bal:,}."
                else:
                    ans = f"{cust['name']} has not made any recorded payment today. Current outstanding balance: ₹{bal:,}."
                return {
                    "question": question_lower,
                    "answer": ans,
                    "period": "Today",
                    "metric": "Customer Payment",
                    "value": paid_today,
                    "explanation": f"Queried today's credit ledger entries and current balance for {cust['name']}.",
                }

        # 2. Inventory / low-stock inquiry
        if any(w in question_lower for w in ["restock", "low stock", "stock", "kammi", "inventory", "ஸ்டாக்", "கம்மி", "स्टॉक", "कम"]):
            for p in products:
                if p["name"].lower() in question_lower and "restock" not in question_lower:
                    status = "below safety threshold" if p["current_stock"] <= p["low_stock_threshold"] else "above safety threshold"
                    return {
                        "question": question_lower,
                        "answer": f"{p['name']} currently has {p['current_stock']} {p['unit']} in stock (minimum threshold: {p['low_stock_threshold']} {p['unit']}, {status}).",
                        "period": "Current Inventory",
                        "metric": f"{p['name']} Stock",
                        "value": p["current_stock"],
                        "explanation": f"Read live inventory count for {p['name']}.",
                    }

            low_stock = _prioritize_low_stock([p for p in products if p.get("current_stock", 0) <= p.get("low_stock_threshold", 5)])
            if low_stock:
                details = ", ".join(
                    f"{p['name']} ({p['current_stock']} {p['unit']} remaining, threshold: {p['low_stock_threshold']} {p['unit']})"
                    for p in low_stock
                )
                priority_names = " and ".join(p["name"] for p in low_stock[:2])
                return {
                    "question": question_lower,
                    "answer": f"You have {len(low_stock)} items requiring restock: {details}. Recommend ordering {priority_names} first.",
                    "period": "Current Inventory",
                    "metric": "Low Stock Count",
                    "value": len(low_stock),
                    "explanation": "Sorted products where current stock is at or below minimum safety threshold.",
                }
            return {
                "question": question_lower,
                "answer": "All product stocks are currently above their minimum safety thresholds.",
                "period": "Current Inventory",
                "metric": "Low Stock Count",
                "value": 0,
                "explanation": "Checked all products against safety thresholds.",
            }

        # 3. Today's sales inquiry
        if any(w in question_lower for w in ["sell today", "sale today", "inniku", "aaj kitna", "today's sale", "evvalo sale", "எவ்வளவு சேல்", "இன்னைக்கு", "आज कितना", "सेल"]):
            credit_today = max(0.0, today_sales - cash_received)
            return {
                "question": question_lower,
                "answer": f"Today's total sales revenue is ₹{int(today_sales):,}. Cash/UPI received: ₹{int(cash_received):,}, pending credit: ₹{int(credit_today):,}.",
                "period": "Today",
                "metric": "Sales Revenue",
                "value": today_sales,
                "explanation": f"Summed all completed transactions for today (₹{int(today_sales):,}).",
            }

        # 4. Top-selling product inquiry
        if any(w in question_lower for w in ["sold the most", "top", "best", "most this week", "highest", "அதிகம்", "सबसे ज्यादा"]):
            if top_products:
                leader = top_products[0]
                runner = top_products[1] if len(top_products) > 1 else None
                ans = f"{leader['product_name']} is your top-selling product this week with {int(leader['quantity_sold'])} {leader['unit']} sold generating ₹{int(leader['revenue']):,}"
                if runner:
                    ans += f", followed by {runner['product_name']} ({int(runner['quantity_sold'])} {runner['unit']}, ₹{int(runner['revenue']):,})."
                else:
                    ans += "."
                return {
                    "question": question_lower,
                    "answer": ans,
                    "period": "Last 7 Days",
                    "metric": "Top Product",
                    "value": leader["product_name"],
                    "explanation": "Aggregated weekly sales volume and revenue across completed line items.",
                }
            return {
                "question": question_lower,
                "answer": "No completed product sales recorded this week yet.",
                "period": "Last 7 Days",
                "metric": "Top Product",
                "value": None,
                "explanation": "Checked weekly transaction line items.",
            }

        # 5. Outstanding credit inquiry
        if any(w in question_lower for w in ["owe", "udhaar", "credit", "kadan", "baki", "கடன்", "உதார்", "பாக்கி", "उधार", "बाकी"]):
            debtors = sorted(
                [c for c in customers if c.get("outstanding_balance", 0) > 0],
                key=lambda x: x["outstanding_balance"],
                reverse=True,
            )
            debtors_str = ", ".join(f"{c['name']} (₹{int(c['outstanding_balance']):,})" for c in debtors) or "none"
            return {
                "question": question_lower,
                "answer": f"Total outstanding customer credit is ₹{int(pending_credit):,}. Balances: {debtors_str}.",
                "period": "All Time",
                "metric": "Outstanding Credit",
                "value": pending_credit,
                "explanation": "Summed live outstanding balances from the customer khata ledger.",
            }

        # 6. Profit / expense analysis
        if any(w in question_lower for w in ["down", "lower", "profit", "why", "லாபம்", "मुनाफा", "क्यों"]):
            net_today = today_sales - today_expenses
            top_exp = max(expense_items, key=lambda e: e["amount"], default=None)
            exp_detail = (
                f" Largest expense today: {top_exp['category'].replace('_', ' ')} (₹{int(top_exp['amount']):,})."
                if top_exp else ""
            )
            trend_text = f"Sales changed {growth_pct:+.1f}% vs yesterday." if growth_pct else "Sales are steady vs yesterday."
            return {
                "question": question_lower,
                "answer": f"Today's net operating estimate is ₹{int(net_today):,} (₹{int(today_sales):,} sales minus ₹{int(today_expenses):,} expenses). {trend_text}{exp_detail}",
                "period": "Today vs Yesterday",
                "metric": "Profitability Analysis",
                "value": net_today,
                "explanation": f"Subtracted today's recorded expenses (₹{int(today_expenses):,}) from today's sales (₹{int(today_sales):,}).",
            }

        return {
            "question": question_lower,
            "answer": f"Your business recorded ₹{int(today_sales):,} in sales today with ₹{int(cash_received):,} received and ₹{int(today_expenses):,} in expenses.",
            "period": "Today",
            "metric": "Daily Overview",
            "value": today_sales,
            "explanation": "Generated from current business ledger summary.",
        }
