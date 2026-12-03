from fastapi.testclient import TestClient

from app.main import app, get_menu_client
from tests.conftest import FixedMenuClient

TSOM = {"signatureType": "TSOM_GARDEN", "size": "MEDIUM", "crust": "WHOLE_WHEAT", "sauces": ["OLIVE_OIL"], "sides": [],
        "stuffedCrust": False, "toppings": [{"name": n, "extra": False} for n in
                                             ["Seasoned Tofu", "Lentils", "Chickpeas", "Spinach", "Mushrooms"]]}


def test_health_reports_llm_and_fallback(client):
    body = client.get("/health").json()
    assert body["status"] == "UP" and "fallback" in body


def test_analyze_endpoint(client):
    r = client.post("/v1/nutrition/analyze", json={"pizza": TSOM})
    assert r.status_code == 200
    body = r.json()
    assert body["dietary"]["vegan"] is True
    assert body["perServing"]["fiber_g"] > 0 and body["whole"]["kcal"] > body["perServing"]["kcal"]


def test_off_menu_pizzas_are_rejected(client):
    bad = {**TSOM, "crust": "GLUTEN_FREE"}
    assert client.post("/v1/nutrition/analyze", json={"pizza": bad}).status_code == 422
    bad = {**TSOM, "toppings": [{"name": "Truffle", "extra": False}]}
    assert client.post("/v1/nutrition/analyze", json={"pizza": bad}).status_code == 422


def test_request_validation(client):
    assert client.post("/v1/recommendations", json={"goals": []}).status_code == 422
    assert client.post("/v1/recommendations", json={"goals": ["IMMORTALITY"]}).status_code == 422
    assert client.post("/v1/assistant/chat", json={"message": "x" * 801}).status_code == 422


def test_recommendations_endpoint(client):
    r = client.post("/v1/recommendations", json={"goals": ["VEGAN", "HIGH_PROTEIN"]})
    assert r.status_code == 200
    assert all(rec["dietary"]["vegan"] for rec in r.json()["recommendations"])


def test_backend_down_means_503_not_made_up_menu(client):
    app.dependency_overrides[get_menu_client] = lambda: FixedMenuClient(fail=True)
    r = TestClient(app).post("/v1/recommendations", json={"goals": ["BALANCED"]})
    assert r.status_code == 503


def test_catalog_endpoint_documents_sources(client):
    body = client.get("/v1/catalog").json()
    assert "USDA FoodData Central" in body["about"]["source"]
    assert body["items"]["topping:Lentils"]["components"][0]["fdcId"] == 172421
