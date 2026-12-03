import httpx
from datetime import datetime, timezone

BASE = "http://127.0.0.1:8000"

def list_lots():
    resp = httpx.get(f"{BASE}/lots")
    if resp.status_code != 200:
        raise SystemExit(f"Failed to fetch lots: {resp.status_code}\n{resp.text}")
    return resp.json()

def list_vacant_slots(lot_id):
    resp = httpx.get(f"{BASE}/lots/{lot_id}/slots")
    if resp.status_code != 200:
        raise SystemExit(f"Failed to fetch slots for lot {lot_id}: {resp.status_code}\n{resp.text}")
    return resp.json()

lots = list_lots()
print("=== Lots ===")
for lot in lots:
    print(f"Lot {lot['id']}: {lot.get('name') or 'Unnamed'}")

print("\n=== Vacant slots (first 10) ===")
count = 0
for lot in lots:
    slots = list_vacant_slots(lot['id'])
    for s in slots:
        if s['status'] == 'free':  # free = not occupied and not reserved
            print(f"  Lot {lot['id']} – slot {s['id']} (number={s.get('slot_number')})")
            count += 1
            if count >= 10:
                break
    if count >= 10:
        break
