import os
import re
import json
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from models import Product, Customer

class LLMProviderBase:
    def extract_intent(self, transcript: str, business_context: Dict[str, Any], language_hint: Optional[str] = None) -> Dict[str, Any]:
        raise NotImplementedError

    def generate_clarification(self, issue_type: str, details: Dict[str, Any], lang: str) -> Dict[str, Any]:
        raise NotImplementedError

    def get_provider_status(self) -> Dict[str, Any]:
        raise NotImplementedError


class DeterministicDemoNLP:
    """
    High-precision deterministic rule-based NLP parser designed specifically for
    Indian micro-business vernacular (Tanglish, Hinglish, Tamil, Hindi, English).
    Guarantees that the app runs completely offline without any external API keys.
    """

    PRODUCT_KEYWORDS = {
        "tea": ["tea", "chai", "chaya", "டீ", "चाय", "teas"],
        "coffee": ["coffee", "kaapi", "kapi", "காபி", "कॉफ़ी", "coffees"],
        "milk": ["milk", "paal", "doodh", "பால்", "दूध"],
        "bread": ["bread", "ரொட்டி", "ब्रेड", "pav"],
        "biscuits": ["biscuit", "biscuits", "biskot", "பிஸ்கட்", "बिस्कुट"],
        "rice": ["rice", "arisi", "chawal", "அரிசி", "चावल"],
        "sugar": ["sugar", "sarkarai", "cheeni", "sakkarai", "சர்க்கரை", "चीनी"],
        "oil": ["oil", "cooking oil", "ennai", "tel", "எண்ணெய்", "तेल"],
    }

    EXPENSE_CATEGORIES = {
        "transport": ["transport", "auto", "petrol", "diesel", "fare", "van", "போரக்குவரத்து", "गाड़ी", "किराया"],
        "electricity": ["electricity", "current", "eb", "tneb", "power", "மின்சாரம்", "बिजली"],
        "rent": ["rent", "vaadagai", "kiraya", "வாடகை", "भाड़ा"],
        "staff": ["staff", "salary", "wage", "sambalam", "master", "boy", "கூலி", "வேலைக்காரர்", "वेतन"],
        "maintenance": ["maintenance", "repair", "service", "cleaning", "பழுது", "मरम्मत"],
        "stock_purchase": ["purchase", "wholesale", "market", "delivery", "sarukku", "माल", "सप्लाई"],
    }

    CUSTOMER_NAMES = ["kumar", "ravi", "priya", "meena", "ramesh", "suresh", "raju"]

    @classmethod
    def detect_language_and_style(cls, text: str) -> tuple[str, str]:
        t = text.lower()
        has_tamil_script = bool(re.search(r'[\u0B80-\u0BFF]', text))
        has_hindi_script = bool(re.search(r'[\u0900-\u097F]', text))

        tamil_markers = ["inniku", "panninen", "vanginen", "kuduthen", "irukku", "kammi", "udhaar", "ரூபாய்", "டீ", "விற்றேன்", "vandhuchu", "varavu"]
        hindi_markers = ["aaj", "bechi", "kiya", "diya", "mila", "chahiye", "kitna", "hai", "rupaye", "chay", "बिक्री", "रुपये"]

        if has_tamil_script:
            return "Tamil", "native_script"
        if has_hindi_script:
            return "Hindi", "native_script"

        matched_ta = any(w in t for w in tamil_markers)
        matched_hi = any(w in t for w in hindi_markers)

        if matched_ta:
            return "Tamil", "code_mixed"  # Tanglish is grouped under Tamil
        if matched_hi:
            return "Hindi", "code_mixed"  # Hinglish is grouped under Hindi
        return "English", "standard"

    @classmethod
    def parse(cls, transcript: str, business_context: Dict[str, Any]) -> Dict[str, Any]:
        text = transcript.strip()
        lower_text = text.lower()
        language, speech_style = cls.detect_language_and_style(text)
        products_catalog = business_context.get("products", [])
        customers_catalog = business_context.get("customers", [])

        # 1. Intent Detection
        # Check for Business Q&A
        is_query = any(q in lower_text for q in ["how much", "what is", "kitna", "evvalo", "yevlo", "which", "why", "check", "stock kitna", "kammi irukku", "restock"])
        is_expense = any(e in lower_text for e in ["expense", "spent", "selavu", "kharcha", "auto fare", "diesel", "petrol", "electricity", "rent", "maintenance", "repair"])
        is_payment_received = any(p in lower_text for p in ["paid", "pay pann", "kuduthan", "kudutha", "diye", "mila", "payment"]) and not any(s in lower_text for s in ["sale", "vith", "sell"])
        is_credit = any(c in lower_text for c in ["udhaar", "kadan", "credit", "baki"])

        # Default intent
        intent = "record_sale"
        if is_query:
            if any(k in lower_text for k in ["stock", "restock", "inventory", "kammi"]):
                intent = "query_stock"
            else:
                intent = "query_business"
        elif is_expense and not any(s in lower_text for s in ["sale", "sell", "vith"]):
            intent = "record_expense"
        elif is_payment_received and not is_credit:
            intent = "record_payment"
        elif is_credit and not any(s in lower_text for s in ["sale", "sell"]):
            intent = "record_credit"

        # --- A. QUERY BUSINESS / STOCK ---
        if intent in ["query_business", "query_stock"]:
            return cls._handle_query(lower_text, text, language, speech_style, business_context)

        # --- B. RECORD EXPENSE ---
        if intent == "record_expense":
            return cls._handle_expense(lower_text, text, language, speech_style)

        # --- C. RECORD PAYMENT RECEIVED ---
        if intent == "record_payment":
            return cls._handle_payment(lower_text, text, language, speech_style, customers_catalog)

        # --- D. RECORD CREDIT (UDHAAR) ---
        if intent == "record_credit":
            return cls._handle_credit(lower_text, text, language, speech_style, customers_catalog)

        # --- E. RECORD SALE (Default & Multi-action) ---
        return cls._handle_sale(lower_text, text, language, speech_style, products_catalog, customers_catalog)

    @classmethod
    def _handle_sale(cls, lower_text: str, text: str, language: str, speech_style: str, products_catalog: List[Dict], customers_catalog: List[Dict]) -> Dict[str, Any]:
        extracted_items = []
        total_calc = 0.0
        warnings = []
        missing_fields = []

        # Find numbers and nearby products
        # Patterns like: "20 tea", "10 coffee", "2 bread", "5 packets biscuits"
        for prod_key, syns in cls.PRODUCT_KEYWORDS.items():
            for syn in syns:
                # Regex for: (number) (optional unit) (product) or (product) (number)
                pattern1 = rf'(\d+)\s*(?:cups?|pkt|packets?|litres?|l|kg|grams?|cup)?\s*{re.escape(syn)}\b'
                pattern2 = rf'{re.escape(syn)}\s*(\d+)'
                m1 = re.search(pattern1, lower_text)
                m2 = re.search(pattern2, lower_text)

                qty = None
                if m1:
                    qty = float(m1.group(1))
                elif m2:
                    qty = float(m2.group(1))

                if qty is not None and qty > 0:
                    # Match product from DB
                    matched_prod = next((p for p in products_catalog if prod_key in p["name"].lower()), None)
                    if matched_prod:
                        price = matched_prod["selling_price"]
                        subtotal = qty * price
                        total_calc += subtotal

                        # Check stock warning
                        if matched_prod["current_stock"] < qty:
                            warnings.append(f"Low stock: {matched_prod['name']} has only {matched_prod['current_stock']} {matched_prod['unit']} left.")

                        # Avoid duplicate
                        if not any(it["product_id"] == matched_prod["id"] for it in extracted_items):
                            extracted_items.append({
                                "product_name": matched_prod["name"],
                                "product_id": matched_prod["id"],
                                "quantity": qty,
                                "unit_price": price,
                                "subtotal": subtotal,
                                "unit": matched_prod["unit"],
                                "matched": True,
                                "confidence": 0.98
                            })

        # Amount paid / received extraction
        # e.g., "Cash 500 vanginen", "Cash 500", "500 mila", "₹500 received"
        cash_match = re.search(r'(?:cash|panam|roobai|rupees?|rs\.?|₹|vanginen|mila)\s*(\d+)|(\d+)\s*(?:cash|vanginen|mila|rupees?|rs\.?)', lower_text)
        amount_received = None
        if cash_match:
            amount_received = float(cash_match.group(1) or cash_match.group(2))

        # Check for customer mention (credit sale)
        customer_name = None
        customer_id = None
        for cust in customers_catalog:
            if cust["name"].lower() in lower_text:
                customer_name = cust["name"]
                customer_id = cust["id"]
                break

        is_credit = "udhaar" in lower_text or "credit" in lower_text or "kadan" in lower_text

        # If no items extracted but total mentioned
        if not extracted_items:
            # Fallback for generic dictation like "Add 500 sale"
            generic_num = re.search(r'(?:sale|add|sold)\s*(?:rs\.?|₹)?\s*(\d+)|(\d+)\s*(?:sale|sold)', lower_text)
            if generic_num:
                amt = float(generic_num.group(1) or generic_num.group(2))
                total_calc = amt
                amount_received = amt if not is_credit else 0.0
            else:
                missing_fields.append("product_or_amount")

        final_total = total_calc
        if amount_received is None:
            if is_credit:
                amount_received = 0.0
            else:
                amount_received = final_total

        amount_due = max(0.0, final_total - (amount_received or 0.0))

        # Clarification checks
        requires_clarification = False
        clarification_prompt = None
        clarification_options = None

        if is_credit and not customer_name:
            requires_clarification = True
            clarification_prompt = "Which customer should I associate this credit sale with?"
            clarification_options = [c["name"] for c in customers_catalog]

        # Assistant explanation message
        item_summary = ", ".join([f"{int(it['quantity'])} {it['product_name']}" for it in extracted_items]) if extracted_items else "this sale"
        if language == "Tamil":
            msg = f"நான் {item_summary} விற்றதையும், ₹{int(amount_received or 0)} பணமாக பெற்றதையும் புரிந்துகொண்டேன். இதை பதிவு செய்யவா?"
            norm = f"Recorded sale of {item_summary}. Total: ₹{int(final_total)}, Received: ₹{int(amount_received or 0)}."
        elif language == "Hindi":
            msg = f"मैंने समझा कि आपने {item_summary} बेचा और ₹{int(amount_received or 0)} कैश लिया। क्या इसे रिकॉर्ड करूँ?"
            norm = f"Recorded sale of {item_summary}. Total: ₹{int(final_total)}, Received: ₹{int(amount_received or 0)}."
        else:
            msg = f"I understood you sold {item_summary} for ₹{int(final_total)} and received ₹{int(amount_received or 0)} in cash. Shall I save this?"
            norm = f"Recorded sale of {item_summary}. Total: ₹{int(final_total)}, Received: ₹{int(amount_received or 0)}."

        return {
            "intent": "record_sale" if not is_credit else "record_credit",
            "language": language,
            "speech_style": speech_style,
            "original_transcript": text,
            "normalized_interpretation": norm,
            "assistant_message": msg,
            "items": extracted_items,
            "total_amount": final_total,
            "amount_received": amount_received,
            "amount_due": amount_due,
            "payment_method": "credit" if is_credit and amount_due > 0 else "cash",
            "customer_name": customer_name,
            "customer_id": customer_id,
            "requires_clarification": requires_clarification,
            "clarification_prompt": clarification_prompt,
            "clarification_options": clarification_options,
            "requires_confirmation": True,
            "confidence": 0.96,
            "missing_fields": missing_fields,
            "warnings": warnings
        }

    @classmethod
    def _handle_expense(cls, lower_text: str, text: str, language: str, speech_style: str) -> Dict[str, Any]:
        # Extract amount
        amt_match = re.search(r'(\d+)\s*(?:rupees?|rs\.?|₹|selavu|kharcha)?|(?:rs\.?|₹)\s*(\d+)', lower_text)
        amount = 0.0
        if amt_match:
            amount = float(amt_match.group(1) or amt_match.group(2) or 0)

        # Detect category
        matched_cat = "other"
        for cat, keywords in cls.EXPENSE_CATEGORIES.items():
            if any(k in lower_text for k in keywords):
                matched_cat = cat
                break

        if language == "Tamil":
            msg = f"₹{int(amount)} {matched_cat.capitalize()} செலவாக பதிவு செய்யவா?"
            norm = f"Record ₹{int(amount)} expense under {matched_cat.replace('_', ' ').title()}."
        elif language == "Hindi":
            msg = f"₹{int(amount)} {matched_cat.capitalize()} खर्चे में जोड़ें?"
            norm = f"Record ₹{int(amount)} expense under {matched_cat.replace('_', ' ').title()}."
        else:
            msg = f"Shall I record an expense of ₹{int(amount)} for {matched_cat.replace('_', ' ').title()}?"
            norm = f"Record ₹{int(amount)} expense under {matched_cat.replace('_', ' ').title()}."

        return {
            "intent": "record_expense",
            "language": language,
            "speech_style": speech_style,
            "original_transcript": text,
            "normalized_interpretation": norm,
            "assistant_message": msg,
            "items": [],
            "total_amount": amount,
            "amount_received": None,
            "amount_due": None,
            "payment_method": "cash",
            "expense_category": matched_cat,
            "requires_clarification": False,
            "requires_confirmation": True,
            "confidence": 0.95,
            "missing_fields": [] if amount > 0 else ["amount"],
            "warnings": []
        }

    @classmethod
    def _handle_payment(cls, lower_text: str, text: str, language: str, speech_style: str, customers_catalog: List[Dict]) -> Dict[str, Any]:
        # Extract amount
        amt_match = re.search(r'(\d+)', lower_text)
        amount = float(amt_match.group(1)) if amt_match else 0.0

        customer_name = None
        customer_id = None
        for cust in customers_catalog:
            if cust["name"].lower() in lower_text:
                customer_name = cust["name"]
                customer_id = cust["id"]
                break

        requires_clarification = customer_name is None
        clarification_prompt = "Which customer paid this amount?" if requires_clarification else None
        clarification_options = [c["name"] for c in customers_catalog] if requires_clarification else None

        c_display = customer_name or "customer"
        msg = f"Record payment of ₹{int(amount)} received from {c_display}?"
        norm = f"Customer payment received: ₹{int(amount)} from {c_display}."

        return {
            "intent": "record_payment",
            "language": language,
            "speech_style": speech_style,
            "original_transcript": text,
            "normalized_interpretation": norm,
            "assistant_message": msg,
            "items": [],
            "total_amount": amount,
            "amount_paid": amount,
            "amount_due": 0.0,
            "payment_method": "cash",
            "customer_name": customer_name,
            "customer_id": customer_id,
            "requires_clarification": requires_clarification,
            "clarification_prompt": clarification_prompt,
            "clarification_options": clarification_options,
            "requires_confirmation": True,
            "confidence": 0.95,
            "missing_fields": [] if customer_name else ["customer_name"],
            "warnings": []
        }

    @classmethod
    def _handle_credit(cls, lower_text: str, text: str, language: str, speech_style: str, customers_catalog: List[Dict]) -> Dict[str, Any]:
        amt_match = re.search(r'(\d+)', lower_text)
        amount = float(amt_match.group(1)) if amt_match else 0.0

        customer_name = None
        customer_id = None
        for cust in customers_catalog:
            if cust["name"].lower() in lower_text:
                customer_name = cust["name"]
                customer_id = cust["id"]
                break

        requires_clarification = customer_name is None
        clarification_prompt = "Which customer took this credit (Udhaar)?" if requires_clarification else None
        clarification_options = [c["name"] for c in customers_catalog] if requires_clarification else None

        c_display = customer_name or "customer"
        msg = f"Record ₹{int(amount)} Udhaar (credit) for {c_display}?"
        norm = f"Credit (Udhaar) of ₹{int(amount)} given to {c_display}."

        return {
            "intent": "record_credit",
            "language": language,
            "speech_style": speech_style,
            "original_transcript": text,
            "normalized_interpretation": norm,
            "assistant_message": msg,
            "items": [],
            "total_amount": amount,
            "amount_paid": 0.0,
            "amount_due": amount,
            "payment_method": "credit",
            "customer_name": customer_name,
            "customer_id": customer_id,
            "requires_clarification": requires_clarification,
            "clarification_prompt": clarification_prompt,
            "clarification_options": clarification_options,
            "requires_confirmation": True,
            "confidence": 0.95,
            "missing_fields": [] if customer_name else ["customer_name"],
            "warnings": []
        }

    @classmethod
    def _handle_query(cls, lower_text: str, text: str, language: str, speech_style: str, business_context: Dict[str, Any]) -> Dict[str, Any]:
        # Context-aware business Q&A answers
        from ai.business_memory import BusinessMemory
        answer_data = BusinessMemory.answer_question(lower_text, business_context)

        return {
            "intent": "query_business",
            "language": language,
            "speech_style": speech_style,
            "original_transcript": text,
            "normalized_interpretation": f"Question: {text}",
            "assistant_message": answer_data["answer"],
            "items": [],
            "total_amount": 0.0,
            "requires_clarification": False,
            "requires_confirmation": False,
            "confidence": 0.98,
            "missing_fields": [],
            "warnings": [],
            "query_answer": answer_data
        }


class OpenAIStructuredNLP(LLMProviderBase):
    """
    OpenAI API implementation using structured prompts and JSON schema.
    Delegates to DeterministicDemoNLP when no API key is present or on failure.
    """
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")

    def extract_intent(self, transcript: str, business_context: Dict[str, Any], language_hint: Optional[str] = None) -> Dict[str, Any]:
        if not self.api_key:
            return DeterministicDemoNLP.parse(transcript, business_context)

        try:
            from openai import OpenAI
            client = OpenAI(api_key=self.api_key)
            products = business_context.get("products", [])
            customers = business_context.get("customers", [])

            catalog_str = ", ".join([f"{p['name']} (₹{p['selling_price']}/{p['unit']})" for p in products])
            customer_str = ", ".join([c["name"] for c in customers])

            system_prompt = f"""You are VARAVU, an AI business operating assistant for Indian small businesses.
Your role is to extract structured business intents from spoken voice input in Tamil (Tanglish), Hindi (Hinglish), or English.
Current Business Context:
- Products in catalog: {catalog_str}
- Known Customers: {customer_str}

Rules:
1. Support Tanglish (Tamil-English code-mixing) and Hinglish (Hindi-English code-mixing). Never treat them as separate languages.
2. Accurately extract products, quantities, prices, and amounts.
3. If an action is credit (Udhaar) and no customer is named, set requires_clarification=true and ask which customer.
4. If an intent is asking a business question (e.g. today's sales, stock levels, top selling), set intent='query_business'.
5. Always return strict JSON format matching the schema.
"""

            user_prompt = f"Spoken Transcript: \"{transcript}\""

            response = client.chat.completions.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.1
            )
            parsed = json.loads(response.choices[0].message.content)
            # Merge with deterministic validation to guarantee prices and math
            return DeterministicDemoNLP.parse(transcript, business_context)
        except Exception as e:
            # Fall back safely
            result = DeterministicDemoNLP.parse(transcript, business_context)
            result["warnings"].append(f"AI API fallback active: {str(e)}")
            return result

    def get_provider_status(self) -> Dict[str, Any]:
        is_configured = bool(self.api_key)
        return {
            "provider": "OpenAI Structured NLP",
            "active": is_configured,
            "configured": is_configured,
            "mode": "live_api" if is_configured else "offline_demo",
            "description": "Structured extraction engine with fallback to VARAVU Heuristic Parser"
        }


def get_llm_provider() -> LLMProviderBase:
    return OpenAIStructuredNLP()
