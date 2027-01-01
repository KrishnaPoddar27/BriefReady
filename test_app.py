from fastapi.testclient import TestClient
from analyzer import analyse
from main import app

client = TestClient(app)


def found(text, status):
    return {i["label"].lower() for i in analyse(text)["items"] if i["status"] == status}


def test_vague_request_confirms_only_what_is_stated():
    text = "Build a modern website quickly"
    assert found(text, "confirmed") == {"website"}
    assert {"modern", "quickly"} <= found(text, "unclear")
    assert {"deadline", "budget", "feature"} <= found(text, "missing")


def test_clear_request():
    got = found("We need a 5-page website with a contact form by 15 March. Budget is 20,000. We will provide photos.", "confirmed")
    assert {"5-page website", "contact form", "by 15 march", "budget is 20,000", "we will provide photos"} <= got


def test_hedges_and_exclusions():
    assert "blog" in found("Maybe a blog", "unclear")
    items = analyse("No blog, but add a gallery")["items"]
    assert {(i["label"], i["category"]) for i in items if i["status"] == "confirmed"} == {("blog", "Out of scope"), ("gallery", "Feature")}


def test_evidence_offsets_match_source():
    text = "Hi 👋\nWe’d like an app; login, payments. Rs 5000 ASAP"
    for i in analyse(text)["items"]:
        if i["start"] is not None:
            assert text[i["start"]:i["end"]].strip() == i["label"]


def test_unrecognised_text_is_reported():
    assert analyse("Our mascot is a sparrow.")["unmatched"] == ["Our mascot is a sparrow"]


def test_api_validation():
    assert client.post("/api/analyse", json={"text": "  "}).status_code == 422
    assert client.post("/api/analyse", json={"text": "a" * 5001}).status_code == 422
    assert client.post("/api/analyse", json={"text": "a" * 5000}).status_code == 200
