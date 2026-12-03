from .conftest import login
from app.routers import detection


def det(x, y, cls):  # a 40x20 box
    return ([x, y, x + 40, y + 20], cls, 0.9)


FAKE = [det(100, 10, 1), det(10, 12, 0), det(60, 11, 1),      # row 1 (given out of order)
        det(10, 100, 1), det(60, 101, 0)]                     # row 2


def test_order_into_rows():
    rows = detection.order_into_rows(FAKE)
    assert [len(r) for r in rows] == [3, 2]
    assert [d[0][0] for d in rows[0]] == [10, 60, 100]


def test_lot_from_image_creates_slots(client, monkeypatch):
    monkeypatch.setattr(detection, "_run_predict", lambda b: FAKE)
    admin = login(client, "admin@t.com", register=False)
    r = client.post("/lots/from-image", data={"name": "Photo lot"},
                    files={"file": ("a.jpg", b"x", "image/jpeg")}, headers=admin)
    assert r.status_code == 201
    body = r.json()
    assert (body["slots_created"], body["occupied"], body["vacant"]) == (5, 3, 2)
    slots = client.get(f"/lots/{body['lot_id']}/slots").json()
    assert sorted(s["slot_number"] for s in slots) == ["R1-01", "R1-02", "R1-03", "R2-01", "R2-02"]
    assert sum(s["status"] == "occupied" for s in slots) == 3
    assert any(l["name"] == "Photo lot" for l in client.get("/lots").json())


def test_lot_from_image_errors(client, monkeypatch):
    monkeypatch.setattr(detection, "_run_predict", lambda b: [])
    admin = login(client, "admin@t.com", register=False)
    f = {"file": ("a.jpg", b"x", "image/jpeg")}
    assert client.post("/lots/from-image", data={"name": "x"}, files=f, headers=admin).status_code == 400
    user = login(client, "u@t.com")
    assert client.post("/lots/from-image", data={"name": "x"}, files=f, headers=user).status_code == 403
