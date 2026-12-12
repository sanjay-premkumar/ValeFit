import json
import unittest
from urllib.request import urlopen


class LocalApiTest(unittest.TestCase):
    def test_health(self):
        with urlopen("http://127.0.0.1:8000/health", timeout=3) as response:
            self.assertEqual(response.status, 200)
            self.assertEqual(json.load(response), {"service": "valefit", "status": "ok"})
