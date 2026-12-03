from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_roll_accepts_count():
    response = client.post("/api/roll", json={"count": 4})
    assert response.status_code == 204
    assert response.content == b""


def test_roll_rejects_out_of_range():
    assert client.post("/api/roll", json={"count": 0}).status_code == 422
    assert client.post("/api/roll", json={"count": 11}).status_code == 422
