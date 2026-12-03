import httpx, json

BASE = "http://127.0.0.1:8000"
resp = httpx.get(f"{BASE}/slots")
if resp.status_code != 200:
    print('Error fetching slots:', resp.status_code, resp.text)
    raise SystemExit
slots = resp.json()
vacant = [s for s in slots if s.get('status') == 'vacant']
print('Vacant slots (show up to 10):')
for s in vacant[:10]:
    print(f"  id={s['id']}, lot={s.get('lot_name')}, number={s.get('slot_number')}")
