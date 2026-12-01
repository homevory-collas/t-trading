"""AI Customer Care Chatbot - Rule-based + LLM fallback"""
import re
from typing import Dict, List, Optional
import os
import json
import httpx


class AIChatbot:
    """Simple rule-based chatbot with LLM fallback (OpenAI-compatible)"""

    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY", "")
        self.model = os.getenv("OPENAI_MODEL", "gpt-3.5-turbo")
        self.base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
        self.fallback_responses = {
            "deposit": "To deposit, go to Wallet → Deposit. Choose method (crypto/card/bank), enter amount, and follow instructions.",
            "withdraw": "To withdraw, go to Wallet → Withdraw. Select method, enter amount & destination, and submit. Processing takes 1-24h.",
            "password": "To reset password, go to Login → Forgot Password. Enter your email and follow the instructions sent to your inbox.",
            "kyc": "To complete KYC, go to Profile → Identity Verification. Upload required documents and wait for approval (usually 1-2 business days).",
            "balance": "Your current balance is shown in the Trading Hub. Demo balance is USD 5,000. Real balance requires deposit.",
            "support": "If you need human support, please use the Contact form or email support@tbet.com. We reply within 24h.",
            "default": "I'm sorry, I don't understand that. Please try rephrasing or contact human support."
        }

    def _match_rule(self, message: str) -> Optional[str]:
        msg = message.lower().strip()
        if any(w in msg for w in ["deposit", "nạp", "top up", "topup"]):
            return self.fallback_responses["deposit"]
        if any(w in msg for w in ["withdraw", "rút", "withdrawal"]):
            return self.fallback_responses["withdraw"]
        if any(w in msg for w in ["password", "mật khẩu", "reset", "quên"]):
            return self.fallback_responses["password"]
        if any(w in msg for w in ["kyc", "xác thực", "identity", "verify"]):
            return self.fallback_responses["kyc"]
        if any(w in msg for w in ["balance", "số dư", "tiền"]):
            return self.fallback_responses["balance"]
        if any(w in msg for w in ["support", "hỗ trợ", "liên hệ", "help"]):
            return self.fallback_responses["support"]
        return None

    async def chat(self, message: str, context: Optional[List[Dict]] = None) -> str:
        """Return chatbot response. Try LLM first, fallback to rules."""
        # Try LLM if configured
        if self.api_key:
            try:
                llm_response = await self._call_llm(message, context)
                if llm_response:
                    return llm_response
            except Exception:
                pass

        # Fallback to rule-based
        rule_response = self._match_rule(message)
        if rule_response:
            return rule_response

        return self.fallback_responses["default"]

    async def _call_llm(self, message: str, context: Optional[List[Dict]]) -> Optional[str]:
        """Call OpenAI-compatible API"""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        messages = context or []
        messages.append({"role": "user", "content": message})

        payload = {
            "model": self.model,
            "messages": messages,
            "max_tokens": 200,
            "temperature": 0.7
        }

        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=payload
            )
            if resp.status_code == 200:
                data = resp.json()
                return data["choices"][0]["message"]["content"]
        return None


# Singleton
chatbot = AIChatbot()