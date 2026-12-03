import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "ai"))
import detect  # noqa: E402


def fake_output():
    out = np.zeros((1, 6, 8400), dtype=np.float32)  # 4 box values + 2 classes
    def put(i, cx, cy, w, h, cls, sc):
        out[0, :4, i] = [cx, cy, w, h]
        out[0, 4 + cls, i] = sc
    put(100, 320, 320, 100, 60, 1, 0.90)   # occupied
    put(101, 322, 320, 100, 60, 1, 0.80)   # duplicate of the above -> removed by NMS
    put(200, 100, 100, 50, 50, 0, 0.70)    # vacant
    put(300, 500, 500, 40, 40, 1, 0.10)    # below confidence -> dropped
    return out


def test_decode_maps_back_to_image_and_applies_nms():
    # 1280x720 image: ratio 0.5, letterbox pad_y 140
    dets = detect.decode(fake_output(), ratio=0.5, pad_x=0, pad_y=140, orig_w=1280, orig_h=720)
    assert len(dets) == 2
    occ = next(d for d in dets if d[1] == 1)
    assert [round(v) for v in occ[0]] == [540, 300, 740, 420]
    assert 0.89 < occ[2] < 0.91
    assert any(d[1] == 0 for d in dets)


def test_letterbox_shape_and_scale():
    img = np.zeros((720, 1280, 3), np.uint8)
    canvas, ratio, px, py = detect.letterbox(img)
    assert canvas.shape == (640, 640, 3) and ratio == 0.5 and px == 0 and 139 <= py <= 140


def test_detect_slots_matching(monkeypatch):
    monkeypatch.setattr(detect, "predict", lambda f, conf=0.25: [
        ([0, 0, 10, 10], 1, 0.9), ([20, 0, 30, 10], 0, 0.9)])
    slots = [{"id": 1, "box": [0, 0, 10, 10]}, {"id": 2, "box": [20, 0, 30, 10]},
             {"id": 3, "box": [500, 500, 510, 510]}]
    assert detect.detect_slots(None, slots) == {1: "occupied", 2: "vacant", 3: "unknown"}


def test_predict_retries_empty_onnx_with_high_resolution_torch(tmp_path, monkeypatch):
    (tmp_path / "best.onnx").touch()
    (tmp_path / "best.pt").touch()
    monkeypatch.setattr(detect, "WEIGHTS", tmp_path)
    monkeypatch.setattr(detect, "_predict_onnx", lambda frame, conf: [])
    calls = []
    expected = [([0, 0, 10, 10], 1, 0.9)]

    def torch_predict(frame, conf, imgsz):
        calls.append(imgsz)
        return expected

    monkeypatch.setattr(detect, "_predict_torch", torch_predict)

    result = detect.predict(np.zeros((20, 20, 3), dtype=np.uint8))

    assert result == expected
    assert calls == [1280]
