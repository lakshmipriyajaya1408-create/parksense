"""Availability prediction: P(slot occupied) at a future time, trained on occupancy logs.

Only numpy is required to prepare data and score; the classifier tries XGBoost first, then
scikit-learn, then a plain hour-of-week table, so training still works if a compiled package
is blocked on the machine.
"""
import datetime as dt
import os
import pickle

import numpy as np

LOCAL_OFFSET = dt.timedelta(hours=float(os.getenv("LOCAL_UTC_OFFSET_HOURS", "5.5")))  # IST
HOLIDAYS = {(1, 1), (1, 26), (8, 15), (10, 2), (12, 25)}  # (month, day); add festival dates here
HOUR = dt.timedelta(hours=1)

WEEKDAY_CURVE = [0.08, 0.07, 0.06, 0.06, 0.07, 0.10, 0.25, 0.50, 0.72, 0.88, 0.90, 0.90,
                 0.85, 0.80, 0.88, 0.90, 0.88, 0.72, 0.50, 0.30, 0.22, 0.15, 0.12, 0.09]
WEEKEND_CURVE = [0.05, 0.04, 0.04, 0.04, 0.05, 0.06, 0.10, 0.15, 0.25, 0.40, 0.55, 0.65,
                 0.70, 0.70, 0.68, 0.66, 0.62, 0.60, 0.55, 0.45, 0.35, 0.25, 0.15, 0.08]


# ---------- time helpers ----------
def naive_utc(t: dt.datetime) -> dt.datetime:
    if t.tzinfo is not None:
        t = t.astimezone(dt.timezone.utc).replace(tzinfo=None)
    return t


def to_local(t: dt.datetime) -> dt.datetime:
    return naive_utc(t) + LOCAL_OFFSET


def day_type(local: dt.datetime) -> tuple[int, int]:
    """(is_weekend, is_holiday) for a local datetime."""
    return int(local.weekday() >= 5), int((local.month, local.day) in HOLIDAYS)


# ---------- synthetic history ----------
def simulate(slot_ids, end_utc: dt.datetime, days: int = 28, seed: int = 42):
    """Realistic fake hourly history: office-style weekday peaks, quieter weekends/holidays,
    a busy/quiet factor per day, hour-to-hour drift, and a popularity bias per slot.
    Returns [(slot_id, utc_hour_start_naive, is_occupied), ...]."""
    rng = np.random.default_rng(seed)
    end = naive_utc(end_utc).replace(minute=0, second=0, microsecond=0)
    n_hours = days * 24
    hours = [end - HOUR * (n_hours - 1 - i) for i in range(n_hours)]
    day_factor: dict = {}
    noise = 0.0
    lot_rate = np.empty(n_hours)
    for i, h in enumerate(hours):
        loc = h + LOCAL_OFFSET
        weekend, holiday = day_type(loc)
        curve = WEEKEND_CURVE if (weekend or holiday) else WEEKDAY_CURVE
        if loc.date() not in day_factor:
            day_factor[loc.date()] = rng.normal(0, 0.07)
        noise = 0.7 * noise + rng.normal(0, 0.04)
        lot_rate[i] = np.clip(curve[loc.hour] + day_factor[loc.date()] + noise, 0.02, 0.98)
    bias = rng.normal(0, 0.12, len(slot_ids))
    p = np.clip(lot_rate[:, None] + bias[None, :], 0.01, 0.99)
    occ = rng.random(p.shape) < p
    return [(int(sid), hours[i], bool(occ[i, j]))
            for i in range(n_hours) for j, sid in enumerate(slot_ids)]


# ---------- data preparation ----------
def prepare(slot_ids, timestamps, occupied, test_fraction=0.2):
    slot_ids = np.asarray(slot_ids)
    occ = np.asarray(occupied, dtype=float)
    loc = [to_local(t) for t in timestamps]
    hk = np.array(loc, dtype="datetime64[us]").astype("datetime64[h]")
    uniq, inv = np.unique(hk, return_inverse=True)
    inv = inv.reshape(-1)
    n_u = len(uniq)
    rate_u = np.bincount(inv, weights=occ, minlength=n_u) / np.bincount(inv, minlength=n_u)
    u_local = uniq.astype("datetime64[s]").astype(object)  # python datetimes (local, hour start)

    cut = min(max(1, int(n_u * (1 - test_fraction))), n_u - 1)  # time-based split
    sums: dict = {}
    cnts: dict = {}
    for k in range(cut):
        key = (u_local[k].weekday(), u_local[k].hour)
        sums[key] = sums.get(key, 0.0) + rate_u[k]
        cnts[key] = cnts.get(key, 0) + 1
    profile = {k: sums[k] / cnts[k] for k in sums}  # mean lot occupancy by (weekday, hour)

    train_rows = inv < cut
    global_mean = float(occ[train_rows].mean())
    su, sinv = np.unique(slot_ids, return_inverse=True)
    sinv = sinv.reshape(-1)
    s_sum = np.bincount(sinv[train_rows], weights=occ[train_rows], minlength=len(su))
    s_cnt = np.bincount(sinv[train_rows], minlength=len(su))
    slot_mean = {int(su[i]): float(s_sum[i] / s_cnt[i]) if s_cnt[i] else global_mean
                 for i in range(len(su))}
    slot_mean_arr = np.array([slot_mean[int(s)] for s in su])

    index = {u: i for i, u in enumerate(uniq)}
    lag_actual = np.empty(n_u)   # previous hour's real lot rate (near-term situation)
    lag_profile = np.empty(n_u)  # previous hour's typical rate (far-horizon situation)
    hour_u = np.empty(n_u)
    dow_u = np.empty(n_u)
    weekend_u = np.empty(n_u)
    holiday_u = np.empty(n_u)
    base_u = np.empty(n_u)
    for k in range(n_u):
        l = u_local[k]
        prev = l - HOUR
        lag_profile[k] = profile.get((prev.weekday(), prev.hour), global_mean)
        pk = uniq[k] - np.timedelta64(1, "h")
        lag_actual[k] = rate_u[index[pk]] if pk in index else lag_profile[k]
        hour_u[k], dow_u[k] = l.hour, l.weekday()
        weekend_u[k], holiday_u[k] = day_type(l)
        base_u[k] = profile.get((l.weekday(), l.hour), global_mean)

    def matrix(lag_u):
        return np.column_stack([hour_u[inv], dow_u[inv], weekend_u[inv], holiday_u[inv],
                                slot_mean_arr[sinv], lag_u[inv]])

    test_rows = ~train_rows
    y = occ.astype(int)
    return {"Xtr": matrix(lag_actual)[train_rows], "ytr": y[train_rows],
            "Xte_near": matrix(lag_actual)[test_rows], "Xte_far": matrix(lag_profile)[test_rows],
            "yte": y[test_rows], "base_p": base_u[inv][test_rows],
            "profile": profile, "slot_mean": slot_mean, "global_mean": global_mean,
            "n_hours": n_u}


# ---------- metrics (numpy only) ----------
def _ranks(a):
    order = np.argsort(a, kind="mergesort")
    s = a[order]
    ranks = np.empty(len(a))
    i = 0
    while i < len(a):
        j = i
        while j + 1 < len(a) and s[j + 1] == s[i]:
            j += 1
        ranks[order[i:j + 1]] = (i + j) / 2 + 1
        i = j + 1
    return ranks


def scores(y, p):
    y = np.asarray(y)
    pred = (p >= 0.5).astype(int)
    tp = int(((pred == 1) & (y == 1)).sum())
    fp = int(((pred == 1) & (y == 0)).sum())
    fn = int(((pred == 0) & (y == 1)).sum())
    f1 = 2 * tp / (2 * tp + fp + fn) if (2 * tp + fp + fn) else 0.0
    pos, neg = int((y == 1).sum()), int((y == 0).sum())
    auc = None
    if pos and neg:
        r = _ranks(np.asarray(p, dtype=float))
        auc = (r[y == 1].sum() - pos * (pos + 1) / 2) / (pos * neg)
    return {"accuracy": round(float((pred == y).mean()), 4), "f1": round(f1, 4),
            "roc_auc": None if auc is None else round(float(auc), 4)}


# ---------- classifiers ----------
class ProfileBaseline:
    """Last-resort model: average occupancy per (weekday, hour). Needs no compiled packages."""

    def fit(self, X, y):
        sums: dict = {}
        for (hour, dow), v in zip(X[:, :2], y):
            sums.setdefault((int(dow), int(hour)), []).append(v)
        self.table = {k: float(np.mean(v)) for k, v in sums.items()}
        self.mean = float(np.mean(y))
        return self

    def predict_proba(self, X):
        p = np.array([self.table.get((int(d), int(h)), self.mean) for h, d in X[:, :2]])
        return np.column_stack([1 - p, p])


def _xgb():
    from xgboost import XGBClassifier
    return XGBClassifier(n_estimators=150, max_depth=4, learning_rate=0.1, subsample=0.9,
                         eval_metric="logloss", n_jobs=1)


def _hgb():
    from sklearn.ensemble import HistGradientBoostingClassifier
    return HistGradientBoostingClassifier(max_iter=150, max_depth=4)


CANDIDATES = [("xgboost", _xgb), ("sklearn-hgb", _hgb), ("profile-baseline", ProfileBaseline)]


# ---------- train / predict ----------
def train(slot_ids, timestamps, occupied, test_fraction=0.2):
    d = prepare(slot_ids, timestamps, occupied, test_fraction)
    errors = []
    for name, factory in CANDIDATES:
        try:
            model = factory()
            model.fit(d["Xtr"], d["ytr"])
            p_near = model.predict_proba(d["Xte_near"])[:, 1]
            p_far = model.predict_proba(d["Xte_far"])[:, 1]
            break
        except Exception as e:  # compiled package missing or blocked
            errors.append(f"{name}: {e}")
    else:
        raise RuntimeError("No classifier could be trained: " + "; ".join(errors))
    metrics = {"near_term": scores(d["yte"], p_near),
               "far_horizon": scores(d["yte"], p_far),
               "baseline_hour_of_week": scores(d["yte"], d["base_p"])}
    return {"kind": name, "model": model, "profile": d["profile"], "slot_mean": d["slot_mean"],
            "global_mean": d["global_mean"], "metrics": metrics,
            "train_rows": int(len(d["ytr"])), "test_rows": int(len(d["yte"])),
            "hours": int(d["n_hours"]), "skipped": errors}


def predict_occupancy(bundle, slot_ids, at_utc, live_lot_rate=None, now_utc=None):
    """P(occupied) for each slot at time `at_utc`. Within the next hour the live lot occupancy is
    used as the 'recent occupancy' feature; further out, the typical rate for the previous hour."""
    at = naive_utc(at_utc)
    now = naive_utc(now_utc) if now_utc else dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
    loc = at + LOCAL_OFFSET
    weekend, holiday = day_type(loc)
    prev = loc - HOUR
    if live_lot_rate is not None and dt.timedelta(0) <= at - now <= HOUR:
        lag = live_lot_rate
    else:
        lag = bundle["profile"].get((prev.weekday(), prev.hour), bundle["global_mean"])
    gm = bundle["global_mean"]
    X = np.array([[loc.hour, loc.weekday(), weekend, holiday,
                   bundle["slot_mean"].get(int(s), gm), lag] for s in slot_ids], dtype=float)
    return bundle["model"].predict_proba(X)[:, 1]


def save(bundle, path):
    with open(path, "wb") as f:
        pickle.dump(bundle, f)


def load(path):
    with open(path, "rb") as f:
        return pickle.load(f)
