import requests
import json
import time

LARAVEL_BASE = "http://127.0.0.1:8000/api"
NESTJS_BASE = "http://127.0.0.1:8001/api"

def print_result(title, l_res, n_res):
    print(f"\n=======================================================")
    print(f"TEST: {title}")
    print(f"=======================================================")
    print(f"[Laravel] Status: {l_res.status_code}")
    print(f"[NestJS]  Status: {n_res.status_code}")
    assert l_res.status_code == n_res.status_code, f"Status code mismatch! L={l_res.status_code}, N={n_res.status_code}"

    try:
        l_json = l_res.json()
    except Exception:
        l_json = l_res.text
    try:
        n_json = n_res.json()
    except Exception:
        n_json = n_res.text

    print(f"[Laravel] Response:\n{json.dumps(l_json, indent=2, ensure_ascii=False)[:350]}...")
    print(f"[NestJS]  Response:\n{json.dumps(n_json, indent=2, ensure_ascii=False)[:350]}...")

    if isinstance(l_json, dict) and isinstance(n_json, dict):
        l_keys = set(l_json.keys())
        n_keys = set(n_json.keys())
        print(f"Key match: {l_keys == n_keys} (Laravel: {l_keys}, NestJS: {n_keys})")
        assert l_keys == n_keys, f"Keys mismatch! Missing: {l_keys - n_keys}, Extra: {n_keys - l_keys}"

    elif isinstance(l_json, list) and isinstance(n_json, list):
        print(f"List lengths: Laravel={len(l_json)}, NestJS={len(n_json)}")
        assert len(l_json) == len(n_json), f"List lengths mismatch! L={len(l_json)}, N={len(n_json)}"
        if len(l_json) > 0 and isinstance(l_json[0], dict) and isinstance(n_json[0], dict):
            l_item_keys = set(l_json[0].keys())
            n_item_keys = set(n_json[0].keys())
            print(f"Item Key match: {l_item_keys == n_item_keys} (Laravel: {l_item_keys}, NestJS: {n_item_keys})")
            assert l_item_keys == n_item_keys, f"Item keys mismatch! Missing: {l_item_keys - n_item_keys}, Extra: {n_item_keys - l_item_keys}"

    print(">>> STATUS: PASSED (CONTRACT MATCH)")

def run():
    s_l = requests.Session()
    s_l.headers.update({"Accept": "application/json", "Content-Type": "application/json"})
    s_n = requests.Session()
    s_n.headers.update({"Accept": "application/json", "Content-Type": "application/json"})

    # Admin tokens
    admin_l_token = s_l.post(f"{LARAVEL_BASE}/login", json={"email": "admin@crm.com", "password": "admin123"}).json()["token"]
    admin_n_token = s_n.post(f"{NESTJS_BASE}/login", json={"email": "admin@crm.com", "password": "admin123"}).json()["token"]

    # Commercial tokens (Jean id 2)
    comm_l_token = s_l.post(f"{LARAVEL_BASE}/login", json={"email": "jean@crm.com", "password": "comm123"}).json()["token"]
    comm_n_token = s_n.post(f"{NESTJS_BASE}/login", json={"email": "jean@crm.com", "password": "comm123"}).json()["token"]

    headers_admin_l = {"Authorization": f"Bearer {admin_l_token}"}
    headers_admin_n = {"Authorization": f"Bearer {admin_n_token}"}
    headers_comm_l = {"Authorization": f"Bearer {comm_l_token}"}
    headers_comm_n = {"Authorization": f"Bearer {comm_n_token}"}

    # 1. GET /contacts (Admin)
    l1 = s_l.get(f"{LARAVEL_BASE}/contacts", headers=headers_admin_l)
    n1 = s_n.get(f"{NESTJS_BASE}/contacts", headers=headers_admin_n)
    print_result("1. GET /contacts (Admin)", l1, n1)

    # 2. GET /contacts (Commercial isolation)
    l2 = s_l.get(f"{LARAVEL_BASE}/contacts", headers=headers_comm_l)
    n2 = s_n.get(f"{NESTJS_BASE}/contacts", headers=headers_comm_n)
    print_result("2. GET /contacts (Commercial isolation)", l2, n2)

    # 3. GET /contacts/1 (Show contact)
    l3 = s_l.get(f"{LARAVEL_BASE}/contacts/1", headers=headers_admin_l)
    n3 = s_n.get(f"{NESTJS_BASE}/contacts/1", headers=headers_admin_n)
    print_result("3. GET /contacts/1 (Show contact)", l3, n3)

    # 4. GET /contacts/99999 (Not Found - 404)
    l4 = s_l.get(f"{LARAVEL_BASE}/contacts/99999", headers=headers_admin_l)
    n4 = s_n.get(f"{NESTJS_BASE}/contacts/99999", headers=headers_admin_n)
    print_result("4. GET /contacts/99999 (404)", l4, n4)

    # 5. GET /rappels (Admin)
    l5 = s_l.get(f"{LARAVEL_BASE}/rappels", headers=headers_admin_l)
    n5 = s_n.get(f"{NESTJS_BASE}/rappels", headers=headers_admin_n)
    print_result("5. GET /rappels (Admin)", l5, n5)

    # 6. GET /rappels (Commercial isolation)
    l6 = s_l.get(f"{LARAVEL_BASE}/rappels", headers=headers_comm_l)
    n6 = s_n.get(f"{NESTJS_BASE}/rappels", headers=headers_comm_n)
    print_result("6. GET /rappels (Commercial isolation)", l6, n6)

    # 7. PATCH /rappels/99999/status (404)
    l7 = s_l.patch(f"{LARAVEL_BASE}/rappels/99999/status", json={"etat": "Traité"}, headers=headers_admin_l)
    n7 = s_n.patch(f"{NESTJS_BASE}/rappels/99999/status", json={"etat": "Traité"}, headers=headers_admin_n)
    print_result("7. PATCH /rappels/99999/status (404)", l7, n7)

    # 8. PATCH /rappels/1/status (Missing raison for Non traité - 422)
    l8 = s_l.patch(f"{LARAVEL_BASE}/rappels/1/status", json={"etat": "Non traité"}, headers=headers_admin_l)
    n8 = s_n.patch(f"{NESTJS_BASE}/rappels/1/status", json={"etat": "Non traité"}, headers=headers_admin_n)
    print_result("8. PATCH /rappels/1/status (Missing raison - 422)", l8, n8)

    # 9. GET /rendez-vous (Admin)
    l9 = s_l.get(f"{LARAVEL_BASE}/rendez-vous", headers=headers_admin_l)
    n9 = s_n.get(f"{NESTJS_BASE}/rendez-vous", headers=headers_admin_n)
    print_result("9. GET /rendez-vous (Admin)", l9, n9)

    # 10. GET /rendez-vous (Commercial isolation)
    l10 = s_l.get(f"{LARAVEL_BASE}/rendez-vous", headers=headers_comm_l)
    n10 = s_n.get(f"{NESTJS_BASE}/rendez-vous", headers=headers_comm_n)
    print_result("10. GET /rendez-vous (Commercial isolation)", l10, n10)

    # 11. GET /rendez-vous/1 (Show RDV)
    l11 = s_l.get(f"{LARAVEL_BASE}/rendez-vous/1", headers=headers_admin_l)
    n11 = s_n.get(f"{NESTJS_BASE}/rendez-vous/1", headers=headers_admin_n)
    print_result("11. GET /rendez-vous/1 (Show RDV)", l11, n11)

    # 12. GET /rendez-vous/99999 (404)
    l12 = s_l.get(f"{LARAVEL_BASE}/rendez-vous/99999", headers=headers_admin_l)
    n12 = s_n.get(f"{NESTJS_BASE}/rendez-vous/99999", headers=headers_admin_n)
    print_result("12. GET /rendez-vous/99999 (404)", l12, n12)

    # 13. PUT /rendez-vous/1 (Missing resultat for Réalisé - 422)
    payload_rdv_invalid = {
        "service_id": 2,
        "date_rdv": "2026-08-14",
        "heure": "14:30:00",
        "etat": "Réalisé",
        "remarque": "Test validation"
    }
    l13 = s_l.put(f"{LARAVEL_BASE}/rendez-vous/1", json=payload_rdv_invalid, headers=headers_admin_l)
    n13 = s_n.put(f"{NESTJS_BASE}/rendez-vous/1", json=payload_rdv_invalid, headers=headers_admin_n)
    print_result("13. PUT /rendez-vous/1 (Missing resultat for Réalisé - 422)", l13, n13)

    print("\nALL CONTACTS, RAPPELS & RENDEZ-VOUS CONTRACT PARITY TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run()
