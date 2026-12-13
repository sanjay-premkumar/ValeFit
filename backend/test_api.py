import json
import unittest

from coach import OUTPUT, compile_rules
from main import app


async def request(payload=None):
    messages = []

    async def receive():
        return {"type": "http.request", "body": json.dumps(payload).encode()}

    async def send(message):
        messages.append(message)

    await app({
        "type": "http", "method": "GET" if payload is None else "POST",
        "path": "/health" if payload is None else "/v1/insights",
        "headers": [(b"content-type", b"application/json")], "query_string": b"",
    }, receive, send)
    return messages[0]["status"], json.loads(messages[1]["body"])


class LocalApiTest(unittest.IsolatedAsyncioTestCase):
    async def test_health(self):
        self.assertEqual(await request(), (200, {"service": "valefit", "status": "ok"}))

    async def test_states(self):
        for n, m, state in [(0, 0, "start"), (2, 2, "building"), (3, 3, "steady"),
                            (6, 3, "repeat"), (7, 3, "plan")]:
            status, result = await request(dict(metric="Water", recorded=n, met=m))
            self.assertEqual((status, result["state"]), (200, state))

    async def test_invalid(self):
        for patch in [dict(metric="unknown"), dict(recorded=8), dict(met=4),
                      dict(met=True), dict(met=-1), dict(name="example")]:
            status, _ = await request({**dict(metric="Steps", recorded=3, met=1), **patch})
            self.assertEqual(status, 422)

    def test_offline_copy(self):
        self.assertEqual(json.loads(OUTPUT.read_text()), compile_rules())
