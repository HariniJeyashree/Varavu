import json
import os
import re
from typing import Any, Dict, List, Optional, Tuple


class LLMProviderBase:
    """Base interface for intent extraction providers."""

    def extract_intent(self, transcript: str, business_context: Dict[str, Any], language_hint: Optional[str] = None) -> Dict[str, Any]:
        raise NotImplementedError

    def get_provider_status(self) -> Dict[str, Any]:
        raise NotImplementedError


class DeterministicDemoNLP:
    """
    Offline rule-based NLP engine for Indian micro-business vernacular
    (Tamil/Tanglish, Hindi/Hinglish, English).
    Per competition norms: runs 100% offline without external API keys;
    open-vocabulary NLU & uncataloged pricing require OPENAI_API_KEY.
    """

    NUMBER_WORDS = {
        "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
        "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
        "eleven": "11", "twelve": "12", "fifteen": "15", "twenty": "20",
        "thirty": "30", "forty": "40", "fifty": "50", "hundred": "100",
        "oru": "1", "onnu": "1", "rendu": "2", "moonu": "3", "naalu": "4", "anju": "5",
        "ek": "1", "do": "2", "teen": "3", "char": "4", "paanch": "5", "das": "10", "sau": "100",
        "ஒரு": "1", "ஒன்று": "1", "ஒண்ணு": "1", "ரெண்டு": "2", "இரண்டு": "2",
        "மூணு": "3", "மூன்று": "3", "நாலு": "4", "நான்கு": "4", "அஞ்சு": "5", "ஐந்து": "5",
        "ஆறு": "6", "ஏழு": "7", "எட்டு": "8", "ஒன்பது": "9", "பத்து": "10",
        "பன்னெண்டு": "12", "பதினைந்து": "15", "இருபது": "20", "முப்பது": "30",
        "நாற்பது": "40", "ஐம்பது": "50", "நூறு": "100",
        "एक": "1", "दो": "2", "तीन": "3", "चार": "4", "पांच": "5", "पाँच": "5",
        "छह": "6", "सात": "7", "आठ": "8", "नौ": "9", "दस": "10", "बीस": "20", "तीस": "30", "पचास": "50", "सौ": "100",
    }

    SYNONYMS = {
        "tea": ["tea", "chai", "chaya", "டீ", "தேநீர்", "சாய்", "चाय", "teas"],
        "coffee": ["coffee", "kaapi", "kapi", "காபி", "காஃபி", "காப்பி", "कॉफ़ी", "कॉफी", "काफी", "coffees"],
        "milk": ["milk", "paal", "doodh", "பால்", "மில்க்", "दूध"],
        "bread": ["bread", "breads", "ரொட்டி", "பிரெட்", "ப்ரெட்", "ब्रेड", "पाव", "pav"],
        "biscuits": ["biscuit", "biscuits", "biskot", "பிஸ்கட்", "பிஸ்கெட்", "பிஸ்கட்டு", "बिस्कुट", "बिस्किट"],
        "rice": ["rice", "arisi", "chawal", "அரிசி", "ரைஸ்", "चावल"],
        "sugar": ["sugar", "sarkarai", "cheeni", "sakkarai", "சர்க்கரை", "சக்கரை", "சுகர்", "चीनी", "शक्कर"],
        "cooking oil": ["oil", "cooking oil", "ennai", "tel", "எண்ணெய்", "ஆயில்", "तेल"],
    }

    UNLISTED_ITEM_ALIASES = {
        "Bajji": ["bajji", "bhajji", "பஜ்ஜி", "बज्जी", "भज्जी"],
        "Bonda": ["bonda", "போண்டா", "बोंडा"],
        "Samosa": ["samosa", "samosas", "சம்சா", "சமோசா", "समोसा"],
        "Vada": ["vada", "vadai", "வடை", "वड़ा"],
        "Puff": ["puff", "puffs", "பப்ஸ்"],
        "Idli": ["idli", "idly", "இட்லி", "इडली"],
        "Dosa": ["dosa", "dosai", "தோசை", "डोसा"],
        "Poori": ["poori", "puri", "பூரி", "पूरी"],
        "Pongal": ["pongal", "பொங்கல்"],
        "Bun": ["bun", "buns", "பன்"],
        "Cake": ["cake", "cakes", "கேக்"],
        "Juice": ["juice", "ஜூஸ்"],
        "Water Bottle": ["water", "water bottle", "தண்ணீர்"],
    }

    EXPENSE_CATEGORIES = {
        "transport": ["transport", "auto", "petrol", "diesel", "fare", "van", "போக்குவரத்து", "ஆட்டோ", "பெட்ரோல்", "गाड़ी", "किराया"],
        "electricity": ["electricity", "current", "eb", "tneb", "power", "மின்சாரம்", "கரண்ட்", "बिजली"],
        "rent": ["rent", "vaadagai", "kiraya", "வாடகை", "भाड़ा"],
        "staff": ["staff", "salary", "wage", "sambalam", "master", "boy", "கூலி", "சம்பளம்", "वेतन"],
        "maintenance": ["maintenance", "repair", "service", "cleaning", "பழுது", "मरम्मत"],
        "stock_purchase": ["purchase", "wholesale", "market", "delivery", "sarukku", "माल", "सप्लाई"],
    }

    @classmethod
    def _normalize_numbers(cls, lower_text: str) -> str:
        tokens = re.split(r"(\s+|[.,!?;:])", lower_text)
        return "".join(cls.NUMBER_WORDS.get(tok, tok) for tok in tokens)

    @staticmethod
    def _term_pattern(term: str) -> str:
        esc = re.escape(term)
        # Avoid \b around Indic scripts because combining vowel signs (Mc) break \w boundaries
        if term.isascii():
            return rf"(?<![a-z0-9]){esc}(?![a-z0-9])"
        return rf"(?:^|(?<=[\s.,!?;:0-9])){esc}(?=$|[\s.,!?;:]|யும்|வும்|கள்|யை|ஐ|க்கு|ல)"

    @staticmethod
    def detect_language_and_style(text: str) -> Tuple[str, str]:
        t = text.lower()
        if re.search(r"[\u0B80-\u0BFF]", text):
            return "Tamil", "native_script"
        if re.search(r"[\u0900-\u097F]", text):
            return "Hindi", "native_script"
        if any(w in t for w in ["inniku", "panninen", "vanginen", "kuduthen", "irukku", "kammi", "udhaar", "vandhuchu", "varavu", "evvalo", "vachirukkar"]):
            return "Tamil", "code_mixed"
        if any(w in t for w in ["aaj", "bechi", "kiya", "kiye", "diya", "mila", "chahiye", "kitna", "hai", "rupaye", "chay"]):
            return "Hindi", "code_mixed"
        return "English", "standard"

    @staticmethod
    def _find_customer(lower_text: str, customers: List[Dict[str, Any]]) -> Tuple[Optional[str], Optional[str]]:
        for cust in customers:
            if cust["name"].lower() in lower_text:
                return cust["name"], cust["id"]
        return None, None

    @staticmethod
    def _detect_payment_method(lower_text: str, default: str = "cash") -> str:
        if any(u in lower_text for u in ("upi", "gpay", "google pay", "phonepe", "paytm", "online", "யுபிஐ", "ஜிபே")):
            return "upi"
        return default

    @classmethod
    def _product_terms(cls, product: Dict[str, Any]) -> List[str]:
        pname = product["name"].lower().strip()
        terms = [pname]
        if pname.endswith("s"):
            terms.append(pname[:-1])
        for key, syns in cls.SYNONYMS.items():
            if key in pname or pname in syns:
                terms.extend(syns)
        return list(dict.fromkeys(terms))

    @classmethod
    def _match_qty_for_terms(cls, lower_text: str, terms: List[str]) -> Optional[float]:
        units = r"(?:cups?|pkts?|packets?|litres?|l|kg|grams?|pieces?|pcs?|கப்|பாக்கெட்|லிட்டர்|கிலோ)?"
        for term in terms:
            tp = cls._term_pattern(term)
            p1 = rf"(\d+(?:\.\d+)?)\s*{units}\s*{tp}"
            p2 = rf"{tp}\s*(\d+(?:\.\d+)?)"
            m = re.search(p1, lower_text) or re.search(p2, lower_text)
            if m:
                qty = float(m.group(1))
                if qty > 0:
                    return qty
        return None

    @classmethod
    def _extract_products_recursive(
        cls,
        lower_text: str,
        catalog: List[Dict[str, Any]],
        index: int = 0,
        seen_ids: Optional[set] = None,
    ) -> Tuple[List[Dict[str, Any]], List[str]]:
        """Recursively scan catalog products against spoken transcript."""
        if index >= len(catalog):
            return [], []

        seen = seen_ids if seen_ids is not None else set()
        prod = catalog[index]
        items: List[Dict[str, Any]] = []
        warnings: List[str] = []

        if prod["id"] not in seen:
            qty = cls._match_qty_for_terms(lower_text, cls._product_terms(prod))
            if qty is not None:
                seen.add(prod["id"])
                price = prod["selling_price"]
                items.append({
                    "product_name": prod["name"],
                    "product_id": prod["id"],
                    "quantity": qty,
                    "unit_price": price,
                    "subtotal": qty * price,
                    "unit": prod["unit"],
                    "matched": True,
                    "confidence": 0.98,
                })
                if prod.get("current_stock", 0) < qty:
                    warnings.append(f"Low stock: {prod['name']} has only {prod['current_stock']} {prod['unit']} left.")

        rest_items, rest_warnings = cls._extract_products_recursive(lower_text, catalog, index + 1, seen)
        return items + rest_items, warnings + rest_warnings

    @classmethod
    def _extract_unlisted_items(cls, lower_text: str, matched_names: set) -> List[Dict[str, Any]]:
        """Extract recognized retail snacks/items not yet present in the store catalog."""
        unlisted: List[Dict[str, Any]] = []
        for display_name, aliases in cls.UNLISTED_ITEM_ALIASES.items():
            if display_name.lower() in matched_names:
                continue
            qty = cls._match_qty_for_terms(lower_text, aliases)
            if qty is not None:
                unlisted.append({
                    "product_name": display_name,
                    "product_id": None,
                    "quantity": qty,
                    "unit_price": 0.0,
                    "subtotal": 0.0,
                    "unit": "piece",
                    "matched": False,
                    "confidence": 0.85,
                })
        return unlisted

    @classmethod
    def _has_any_term(cls, lower_text: str, terms: List[str]) -> bool:
        return any(re.search(cls._term_pattern(t), lower_text) for t in terms)

    @classmethod
    def parse(cls, transcript: str, business_context: Dict[str, Any]) -> Dict[str, Any]:
        text = transcript.strip()
        lower = cls._normalize_numbers(text.lower())
        language, speech_style = cls.detect_language_and_style(text)
        products = business_context.get("products", [])
        customers = business_context.get("customers", [])

        is_query = any(q in lower for q in [
            "how much", "what is", "kitna", "evvalo", "yevlo", "which", "why", "check", "kammi", "restock",
            "எவ்வளவு", "எவ்ளோ", "ஸ்டாக்", "கம்மி", "कितना", "स्टॉक",
        ])
        expense_kws = [k for kws in cls.EXPENSE_CATEGORIES.values() for k in kws]
        is_expense = cls._has_any_term(lower, ["expense", "spent", "selavu", "kharcha", "bill", "செலவு", "खर्च", *expense_kws])
        has_sale_verb = any(s in lower for s in [
            "sale", "sell", "sold", "vith", "சேல்", "விற்றேன்", "வித்தேன்", "பண்ணியிருக்கேன்", "பண்ணினேன்", "ஆட்", "बेचा", "बेची", "सेल",
        ])
        is_payment = any(p in lower for p in ["paid", "pay ", "kuduthan", "kudutha", "diye", "mila", "payment", "கொடுத்தார்", "दिए"]) and not has_sale_verb
        is_credit = any(c in lower for c in ["udhaar", "kadan", "credit", "baki", "கடன்", "உதார்", "उधार", "बाकी"])

        if is_query:
            return cls._handle_query(lower, text, language, speech_style, business_context)
        if is_expense and not has_sale_verb:
            return cls._handle_expense(lower, text, language, speech_style)
        if is_payment and not is_credit:
            return cls._handle_payment(lower, text, language, speech_style, customers)
        if is_credit and not has_sale_verb:
            return cls._handle_credit(lower, text, language, speech_style, customers)
        return cls._handle_sale(lower, text, language, speech_style, products, customers)

    @classmethod
    def _handle_sale(cls, lower: str, text: str, language: str, style: str, products: List[Dict], customers: List[Dict]) -> Dict[str, Any]:
        items, warnings = cls._extract_products_recursive(lower, products)
        matched_names = {it["product_name"].lower() for it in items}
        unlisted = cls._extract_unlisted_items(lower, matched_names)
        items.extend(unlisted)

        if unlisted:
            names = ", ".join(it["product_name"] for it in unlisted)
            warnings.append(
                f"Unlisted items ({names}) are not in your Inventory catalog (unit price ₹0) — set prices in Edit Details or add them to Inventory. Automatic pricing/open-vocabulary NLU requires OPENAI_API_KEY."
            )

        total_calc = sum(it["subtotal"] for it in items)
        missing_fields: List[str] = []

        cash_match = re.search(
            r"(?:cash|upi|gpay|phonepe|panam|roobai|rupees?|rs\.?|₹|ரூபாய்|रुपये|vanginen|mila|received)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:cash|upi|vanginen|mila|rupees?|rs\.?|ரூபாய்|रुपये)",
            lower,
        )
        amount_received = float(cash_match.group(1) or cash_match.group(2)) if cash_match else None
        customer_name, customer_id = cls._find_customer(lower, customers)
        is_credit = any(w in lower for w in ("udhaar", "credit", "kadan", "கடன்", "उधार"))
        pm = cls._detect_payment_method(lower, "cash")

        if not items:
            m = re.search(
                r"(?:sale|add|sold|received|total)\s*(?:of\s*)?(?:rs\.?|₹)?\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rupees?|rs\.?|ரூபாய்|रुपये)",
                lower,
            )
            if m:
                amt = float(m.group(1) or m.group(2))
                total_calc = amt
                amount_received = 0.0 if is_credit else (amount_received if amount_received is not None else amt)
            elif amount_received is not None:
                total_calc = amount_received
            else:
                missing_fields.append("product_or_amount")
                warnings.append("Could not match items or rupee total in Offline Demo Mode — enter details via Edit Details, or set OPENAI_API_KEY for full open-vocabulary NLU.")

        if amount_received is None:
            amount_received = 0.0 if is_credit else total_calc
        amount_due = max(0.0, total_calc - amount_received)
        needs_clarification = is_credit and not customer_name

        summary = ", ".join(f"{int(it['quantity'])} {it['product_name']}" for it in items) if items else "this sale"
        norm = f"Recorded sale of {summary}. Total: ₹{int(total_calc)}, Received: ₹{int(amount_received)}."
        if language == "Tamil":
            msg = f"நான் {summary} விற்றதை புரிந்துகொண்டேன் (மொத்தம் ₹{int(total_calc)}). இதை பதிவு செய்யவா?"
        elif language == "Hindi":
            msg = f"मैंने समझा कि आपने {summary} बेचा (कुल ₹{int(total_calc)})। क्या इसे रिकॉर्ड करूँ?"
        else:
            msg = f"I understood you sold {summary} for ₹{int(total_calc)} ({pm.upper()}). Shall I save this?"

        return {
            "intent": "record_credit" if is_credit else "record_sale",
            "language": language, "speech_style": style, "original_transcript": text,
            "normalized_interpretation": norm, "assistant_message": msg, "items": items,
            "total_amount": total_calc, "amount_received": amount_received, "amount_due": amount_due,
            "payment_method": "credit" if is_credit and amount_due > 0 else pm,
            "customer_name": customer_name, "customer_id": customer_id,
            "requires_clarification": needs_clarification,
            "clarification_prompt": "Which customer should I associate this credit sale with?" if needs_clarification else None,
            "clarification_options": [c["name"] for c in customers] if needs_clarification else None,
            "requires_confirmation": True, "confidence": 0.96 if not unlisted else 0.85,
            "missing_fields": missing_fields, "warnings": warnings,
        }

    @classmethod
    def _handle_expense(cls, lower: str, text: str, language: str, style: str) -> Dict[str, Any]:
        amt_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:rupees?|rs\.?|₹|ரூபாய்|selavu|kharcha)?|(?:rs\.?|₹)\s*(\d+(?:\.\d+)?)", lower)
        amount = float(amt_match.group(1) or amt_match.group(2) or 0) if amt_match else 0.0
        cat = next((c for c, kws in cls.EXPENSE_CATEGORIES.items() if cls._has_any_term(lower, kws)), "other")
        pm = cls._detect_payment_method(lower, "cash")
        cat_label = cat.replace("_", " ").title()
        norm = f"Record ₹{int(amount)} expense under {cat_label}."
        if language == "Tamil":
            msg = f"₹{int(amount)} {cat_label} செலவாக பதிவு செய்யவா?"
        elif language == "Hindi":
            msg = f"₹{int(amount)} {cat_label} खर्चे में जोड़ें?"
        else:
            msg = f"Shall I record an expense of ₹{int(amount)} for {cat_label}?"

        return {
            "intent": "record_expense", "language": language, "speech_style": style,
            "original_transcript": text, "normalized_interpretation": norm, "assistant_message": msg,
            "items": [], "total_amount": amount, "amount_received": amount, "amount_due": 0.0,
            "payment_method": pm, "expense_category": cat,
            "requires_clarification": False, "requires_confirmation": True, "confidence": 0.95,
            "missing_fields": [] if amount > 0 else ["amount"], "warnings": [],
        }

    @classmethod
    def _handle_customer_amount(
        cls, lower: str, text: str, language: str, style: str, customers: List[Dict], is_payment: bool
    ) -> Dict[str, Any]:
        amt_match = re.search(r"(\d+(?:\.\d+)?)", lower)
        amount = float(amt_match.group(1)) if amt_match else 0.0
        customer_name, customer_id = cls._find_customer(lower, customers)
        missing_cust = customer_name is None
        c_display = customer_name or "customer"
        pm = cls._detect_payment_method(lower, "cash")

        if is_payment:
            intent, paid, due = "record_payment", amount, 0.0
            prompt = "Which customer paid this amount?"
            msg = f"Record payment of ₹{int(amount)} received from {c_display}?"
            norm = f"Customer payment received: ₹{int(amount)} from {c_display}."
        else:
            intent, paid, due, pm = "record_credit", 0.0, amount, "credit"
            prompt = "Which customer took this credit (Udhaar)?"
            msg = f"Record ₹{int(amount)} Udhaar (credit) for {c_display}?"
            norm = f"Credit (Udhaar) of ₹{int(amount)} given to {c_display}."

        return {
            "intent": intent, "language": language, "speech_style": style,
            "original_transcript": text, "normalized_interpretation": norm, "assistant_message": msg,
            "items": [], "total_amount": amount, "amount_received": paid, "amount_due": due,
            "payment_method": pm, "customer_name": customer_name, "customer_id": customer_id,
            "requires_clarification": missing_cust,
            "clarification_prompt": prompt if missing_cust else None,
            "clarification_options": [c["name"] for c in customers] if missing_cust else None,
            "requires_confirmation": True, "confidence": 0.95,
            "missing_fields": [] if customer_name else ["customer_name"], "warnings": [],
        }

    @classmethod
    def _handle_payment(cls, lower: str, text: str, language: str, style: str, customers: List[Dict]) -> Dict[str, Any]:
        return cls._handle_customer_amount(lower, text, language, style, customers, is_payment=True)

    @classmethod
    def _handle_credit(cls, lower: str, text: str, language: str, style: str, customers: List[Dict]) -> Dict[str, Any]:
        return cls._handle_customer_amount(lower, text, language, style, customers, is_payment=False)

    @classmethod
    def _handle_query(cls, lower: str, text: str, language: str, style: str, context: Dict[str, Any]) -> Dict[str, Any]:
        from ai.business_memory import BusinessMemory
        answer = BusinessMemory.answer_question(lower, context)
        return {
            "intent": "query_business", "language": language, "speech_style": style,
            "original_transcript": text, "normalized_interpretation": f"Question: {text}",
            "assistant_message": answer["answer"], "items": [], "total_amount": 0.0,
            "requires_clarification": False, "requires_confirmation": False,
            "confidence": 0.98, "missing_fields": [], "warnings": [], "query_answer": answer,
        }


class OpenAIStructuredNLP(LLMProviderBase):
    """OpenAI structured extraction with catalog math reconciliation and offline fallback."""

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")

    def extract_intent(self, transcript: str, business_context: Dict[str, Any], language_hint: Optional[str] = None) -> Dict[str, Any]:
        base = DeterministicDemoNLP.parse(transcript, business_context)
        if not self.api_key:
            return base
        try:
            from openai import OpenAI
            products = business_context.get("products", [])
            customers = business_context.get("customers", [])
            catalog_str = ", ".join(f"{p['name']} (₹{p['selling_price']}/{p['unit']})" for p in products)
            cust_str = ", ".join(c["name"] for c in customers)
            system_prompt = (
                "You are VARAVU, an AI business operating assistant for Indian small businesses. "
                "Extract structured JSON from Tamil/Tanglish, Hindi/Hinglish, or English voice input.\n"
                f"Products in catalog: {catalog_str}\nKnown Customers: {cust_str}\n"
                "Return strict JSON keys: intent (record_sale|record_expense|record_credit|record_payment|query_business), "
                "items ([{product_name, quantity, unit_price}]), assistant_message, payment_method (cash|upi|credit), "
                "customer_name, expense_category, total_amount, amount_received."
            )
            res = OpenAI(api_key=self.api_key).chat.completions.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f'Spoken Transcript: "{transcript}"'},
                ],
                temperature=0.1,
            )
            parsed = json.loads(res.choices[0].message.content or "{}")
            if parsed.get("intent") == "query_business":
                return DeterministicDemoNLP._handle_query(transcript.lower(), transcript, base["language"], base["speech_style"], business_context)

            if isinstance(parsed.get("items"), list) and parsed["items"]:
                reconciled = []
                for raw in parsed["items"]:
                    name = str(raw.get("product_name", "")).strip()
                    qty = max(1.0, float(raw.get("quantity", 1.0) or 1.0))
                    match = next((p for p in products if p["name"].lower() == name.lower() or name.lower() in p["name"].lower()), None)
                    unit_price = match["selling_price"] if match else float(raw.get("unit_price", 0.0) or 0.0)
                    reconciled.append({
                        "product_name": match["name"] if match else name,
                        "product_id": match["id"] if match else None,
                        "quantity": qty,
                        "unit_price": unit_price,
                        "subtotal": qty * unit_price,
                        "unit": match["unit"] if match else "piece",
                        "matched": bool(match),
                        "confidence": 0.96,
                    })
                base["items"] = reconciled
                base["total_amount"] = sum(it["subtotal"] for it in reconciled)
                base["amount_received"] = float(parsed.get("amount_received") or base["total_amount"])
                base["amount_due"] = max(0.0, base["total_amount"] - base["amount_received"])
                base["warnings"] = [w for w in base["warnings"] if "Offline Demo Mode" not in w]

            for key in ("assistant_message", "payment_method", "expense_category"):
                if parsed.get(key):
                    base[key] = parsed[key]
            if parsed.get("customer_name") and not base.get("customer_name"):
                cname, cid = DeterministicDemoNLP._find_customer(parsed["customer_name"].lower(), customers)
                base["customer_name"] = cname or parsed["customer_name"]
                base["customer_id"] = cid
                base["requires_clarification"] = False
            return base
        except Exception as exc:
            base["warnings"].append(f"AI API fallback active ({exc}) — using Offline Demo Mode.")
            return base

    def get_provider_status(self) -> Dict[str, Any]:
        active = bool(self.api_key)
        return {
            "provider": "OpenAI Structured NLP",
            "active": active,
            "configured": active,
            "mode": "live_api" if active else "offline_demo",
            "requires_api_key": "OPENAI_API_KEY",
            "description": (
                "Connected to OpenAI GPT structured extraction."
                if active
                else "Requires OPENAI_API_KEY for open-vocabulary NLU; currently using Offline Demo heuristic parser."
            ),
        }


def get_llm_provider() -> LLMProviderBase:
    return OpenAIStructuredNLP()
