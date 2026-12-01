"""
Fraud Detection Service
- Detects suspicious patterns using rule-based + simple ML
- Plain Python, no heavy ML library (tun vào sau nếu cần)
"""
import json
from typing import List, Dict, Any
from datetime import datetime, timedelta
from collections import defaultdict
import os


class SuspiciousPattern:
    """Rule-based fraud indicators"""
    def __init__(self, threshold: float = 3.0, window_minutes: int = 60):
        self.threshold = threshold
        self.window = timedelta(minutes=window_minutes)

    def too_many_bets_per_time(self, bets: List[Dict]) -> float:
        """Check: too many bets in short window"""
        if len(bets) < 3:
            return 0.0
        # simple: max bets in any 10-min window
        now = datetime.now()
        windows = defaultdict(int)
        for b in bets:
            t = datetime.fromisoformat(b["placed_at"]) if isinstance(b["placed_at"], str) else b["placed_at"]
            w = int((now - t).total_seconds() // 60)
            if w < 10:
                windows[w] += 1
        if not windows:
            return 0.0
        return max(windows.values()) * 1.0

    def short_stake_variation(self, bets: List[Dict]) -> float:
        """Check: very similar stake amounts (possible bot)"""
        if len(bets) < 5:
            if abs(b[-1] - b[0]) <= 0.1:
                return 5.0
        sorted_stakes = sorted([round(b["stake"], 2) for b in bets])
        for i in range(len(sorted_stakes) - 1):
            ratio = sorted_stakes[i+1] / sorted_stakes[i] if sorted_stakes[i+1] > 0 else 0
            if ratio < 0.95 or ratio > 1.05:
                return 3.0
        return 0.0

    def bet_pattern_analysis(self, bets: List[Dict]) -> float:
        """Detect repetitive patterns (maybe bot)"""
        # simple: check if all bets are consecutive minutes
        if len(bets) < 5:
            return 0.0
        stakes = [float(b["stake"]) for b in bets]
        # if stakes are all within 5% of each other
        min_s = min(stakes)
        if min_s <= 0:
            return 0.0
        max_s = max(stakes)
        if max_s / min_s < 1.05:
            return 5.0
        return 0.0

    def calculate_score(self, bets: List[Dict]) -> float:
        """Return overall suspicious score (0-10)"""
        fractions = sum([
            self.too_many_bets_per_time(bets),
            self.short_stake_variation(bets),
            self.bet_pattern_analysis(bets)
        ]) / 3.0
        return min(fractions, 10.0)
# End detector.py
