"""Parking-slot detection.

Backend order:
  1. ai/weights/best.onnx  -> run with OpenCV's DNN module (no PyTorch needed)
  2. ai/weights/best.pt    -> run with ultralytics/PyTorch (if PyTorch works on the machine)
"""
from pathlib import Path

import cv2
import numpy as np

WEIGHTS = Path(__file__).resolve().parent / "weights"
INPUT_SIZE = 640
_net = None
_yolo = None


def box_iou(a, b):
    x1, y1 = max(a[0], b[0]), max(a[1], b[1])
    x2, y2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, x2 - x1) * max(0, y2 - y1)
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union else 0


def letterbox(img, size=INPUT_SIZE):
    """Resize keeping aspect ratio and pad to size x size (same as YOLO training)."""
    h, w = img.shape[:2]
    ratio = min(size / h, size / w)
    nw, nh = int(round(w * ratio)), int(round(h * ratio))
    resized = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
    pad_x, pad_y = (size - nw) / 2, (size - nh) / 2
    top, left = int(round(pad_y - 0.1)), int(round(pad_x - 0.1))
    canvas = cv2.copyMakeBorder(resized, top, size - nh - top, left, size - nw - left,
                                cv2.BORDER_CONSTANT, value=(114, 114, 114))
    return canvas, ratio, left, top


def decode(out, ratio, pad_x, pad_y, orig_w, orig_h, conf=0.25, nms_iou=0.7):
    """YOLOv8 ONNX output (1, 4+nc, N) -> [(xyxy, class_id, score), ...] in image pixels."""
    pred = np.squeeze(np.asarray(out))
    if pred.shape[0] < pred.shape[1]:
        pred = pred.T  # -> (N, 4+nc)
    scores_all = pred[:, 4:]
    cls = scores_all.argmax(1)
    score = scores_all.max(1)
    keep = score >= conf
    pred, cls, score = pred[keep], cls[keep], score[keep]
    if len(pred) == 0:
        return []
    cx, cy, w, h = pred[:, 0], pred[:, 1], pred[:, 2], pred[:, 3]
    x1 = np.clip((cx - w / 2 - pad_x) / ratio, 0, orig_w)
    y1 = np.clip((cy - h / 2 - pad_y) / ratio, 0, orig_h)
    x2 = np.clip((cx + w / 2 - pad_x) / ratio, 0, orig_w)
    y2 = np.clip((cy + h / 2 - pad_y) / ratio, 0, orig_h)
    # per-class NMS: shift each class far apart so boxes of different classes never overlap
    off = cls.astype(np.float32) * 100000.0
    nms_boxes = np.stack([x1 + off, y1, x2 - x1, y2 - y1], 1).tolist()
    idx = cv2.dnn.NMSBoxes(nms_boxes, score.astype(float).tolist(), conf, nms_iou)
    idx = np.array(idx).reshape(-1)
    return [([float(x1[i]), float(y1[i]), float(x2[i]), float(y2[i])], int(cls[i]), float(score[i]))
            for i in idx]


def _predict_onnx(frame, conf):
    global _net
    if _net is None:
        _net = cv2.dnn.readNetFromONNX(str(WEIGHTS / "best.onnx"))
    h, w = frame.shape[:2]
    canvas, ratio, pad_x, pad_y = letterbox(frame)
    blob = cv2.dnn.blobFromImage(canvas, 1 / 255.0, (INPUT_SIZE, INPUT_SIZE), swapRB=True, crop=False)
    _net.setInput(blob)
    out = _net.forward()
    return decode(out, ratio, pad_x, pad_y, w, h, conf=conf)


def _predict_torch(frame, conf, imgsz=1280):
    global _yolo
    if _yolo is None:
        from ultralytics import YOLO  # imported lazily: PyTorch may be blocked on some machines
        _yolo = YOLO(str(WEIGHTS / "best.pt"))
    res = _yolo.predict(frame, conf=conf, imgsz=imgsz, verbose=False)[0]
    return [(b.xyxy[0].tolist(), int(b.cls[0]), float(b.conf[0])) for b in res.boxes]


def predict(frame, conf=0.25):
    """frame: BGR numpy array or an image path. Returns [(xyxy, class_id, score)]; class 0=vacant, 1=occupied."""
    if isinstance(frame, (str, Path)):
        frame = cv2.imread(str(frame))
        if frame is None:
            raise ValueError("Could not read image")
    if (WEIGHTS / "best.onnx").exists():
        detections = _predict_onnx(frame, conf)
        if detections or not (WEIGHTS / "best.pt").exists():
            return detections
        return _predict_torch(frame, conf, imgsz=1280)
    if (WEIGHTS / "best.pt").exists():
        return _predict_torch(frame, conf, imgsz=1280)
    raise FileNotFoundError(f"No weights found in {WEIGHTS} (expected best.onnx or best.pt)")


def detect_slots(frame, slots, conf=0.25, iou_thr=0.3):
    """slots: [{"id": 1, "box": [x1, y1, x2, y2]}, ...] in pixel coords.
    Returns {slot_id: "occupied" | "vacant" | "unknown"}."""
    dets = predict(frame, conf)
    out = {}
    for s in slots:
        best = max(dets, key=lambda d: box_iou(s["box"], d[0]), default=None)
        if best and box_iou(s["box"], best[0]) >= iou_thr:
            out[s["id"]] = "occupied" if best[1] == 1 else "vacant"
        else:
            out[s["id"]] = "unknown"
    return out
