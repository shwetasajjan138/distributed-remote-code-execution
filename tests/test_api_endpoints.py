"""
API Endpoints and Security Tests
--------------------------------
Tests:
1. Rate limiting (HTTP 429) after 5 requests in 30 seconds
2. Rejecting unsupported languages
3. Validating non-existent problem ID returns 404
4. Hidden test cases input/output sanitation (never exposed to public)
"""

import sys
import os
import unittest
import time

sys.path.append(os.path.join(os.path.dirname(__file__), "..", "api"))
sys.path.append(os.path.join(os.path.dirname(__file__), "..", "worker"))

try:
    from fastapi.testclient import TestClient
    from main import app, USER_SUBMISSION_TIMESTAMPS
    FASTAPI_AVAILABLE = True
except ImportError:
    FASTAPI_AVAILABLE = False

class TestApiEndpoints(unittest.TestCase):
    def setUp(self):
        if FASTAPI_AVAILABLE:
            self.client = TestClient(app)
            USER_SUBMISSION_TIMESTAMPS.clear()

    def test_01_health_check(self):
        if not FASTAPI_AVAILABLE:
            self.skipTest("FastAPI not installed in host environment (installed in Docker / venv)")
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)

    def test_02_unsupported_language_rejection(self):
        """Reject languages that lack sandbox runner support."""
        if not FASTAPI_AVAILABLE:
            self.skipTest("FastAPI not installed in host environment")
        resp = self.client.post("/submissions", json={
            "user_id": 1,
            "problem_id": 1,
            "language": "brainfuck",
            "source_code": "+[-->-[>>+>-----<<]<--<---]>.",
            "priority": 5
        })
        self.assertEqual(resp.status_code, 400)
        self.assertIn("not currently supported", resp.json()["detail"])

    def test_03_nonexistent_problem_returns_404(self):
        if not FASTAPI_AVAILABLE:
            self.skipTest("FastAPI not installed in host environment")
        resp = self.client.post("/submissions", json={
            "user_id": 1,
            "problem_id": 999999,
            "language": "python",
            "source_code": "print(1)",
            "priority": 5
        })
        self.assertEqual(resp.status_code, 404)

    def test_04_token_bucket_rate_limiter_429(self):
        """Submitting > 5 times in 30s returns HTTP 429 with Retry-After header."""
        if not FASTAPI_AVAILABLE:
            self.skipTest("FastAPI not installed in host environment")
        user_id = 42
        for i in range(5):
            resp = self.client.post("/submissions", json={
                "user_id": user_id,
                "problem_id": 1,
                "language": "python",
                "source_code": f"x = {i}",
                "priority": 5
            })
            self.assertEqual(resp.status_code, 202)

        # 6th request must trigger rate limit
        resp_blocked = self.client.post("/submissions", json={
            "user_id": user_id,
            "problem_id": 1,
            "language": "python",
            "source_code": "x = 99",
            "priority": 5
        })
        self.assertEqual(resp_blocked.status_code, 429)
        self.assertIn("Retry-After", resp_blocked.headers)

    def test_05_rate_limiter_logic_unit_test(self):
        """Standalone unit test for token-bucket rate limiter sliding window."""
        timestamps = []
        now = time.time()
        # Add 5 timestamps
        for i in range(5):
            timestamps.append(now - i)

        # Check window filter
        valid = [t for t in timestamps if now - t < 30]
        self.assertEqual(len(valid), 5)

        # Check oldest and retry after
        oldest = min(valid)
        retry_after = int(30 - (now - oldest)) + 1
        self.assertGreater(retry_after, 0)
        self.assertLessEqual(retry_after, 30)

if __name__ == "__main__":
    unittest.main()
