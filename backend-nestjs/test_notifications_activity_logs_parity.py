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

        if "data" in l_json and isinstance(l_json["data"], list) and isinstance(n_json["data"], list):
            print(f"Data list lengths: Laravel={len(l_json['data'])}, NestJS={len(n_json['data'])}")
            if len(l_json["data"]) > 0 and len(n_json["data"]) > 0:
                l_item_keys = set(l_json["data"][0].keys())
                n_item_keys = set(n_json["data"][0].keys())
                print(f"ActivityLog Item Key match: {l_item_keys == n_item_keys}")
                assert l_item_keys == n_item_keys, f"Item keys mismatch! Missing: {l_item_keys - n_item_keys}, Extra: {n_item_keys - l_item_keys}"
                # Verify details is parsed object
                assert isinstance(n_json["data"][0]["details"], (dict, list, type(None))), "Details must be a parsed object or null"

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

    # 1. GET /notifications as Admin
    l1 = s_l.get(f"{LARAVEL_BASE}/notifications", headers=headers_admin_l)
    n1 = s_n.get(f"{NESTJS_BASE}/notifications", headers=headers_admin_n)
    print_result("1. GET /notifications (Admin)", l1, n1)

    # 2. GET /notifications as Commercial
    l2 = s_l.get(f"{LARAVEL_BASE}/notifications", headers=headers_comm_l)
    n2 = s_n.get(f"{NESTJS_BASE}/notifications", headers=headers_comm_n)
    print_result("2. GET /notifications (Commercial)", l2, n2)

    # 3. PATCH /notifications/99999/read (404)
    l3 = s_l.patch(f"{LARAVEL_BASE}/notifications/99999/read", headers=headers_admin_l)
    n3 = s_n.patch(f"{NESTJS_BASE}/notifications/99999/read", headers=headers_admin_n)
    print_result("3. PATCH /notifications/99999/read (404)", l3, n3)

    # 4. POST /notifications/mark-all-read
    l4 = s_l.post(f"{LARAVEL_BASE}/notifications/mark-all-read", headers=headers_comm_l)
    n4 = s_n.post(f"{NESTJS_BASE}/notifications/mark-all-read", headers=headers_comm_n)
    print_result("4. POST /notifications/mark-all-read (200)", l4, n4)

    # 5. GET /activity-logs as Admin (Laravel Pagination structure)
    l5 = s_l.get(f"{LARAVEL_BASE}/activity-logs", headers=headers_admin_l)
    n5 = s_n.get(f"{NESTJS_BASE}/activity-logs", headers=headers_admin_n)
    print_result("5. GET /activity-logs (Admin Paginated Logs)", l5, n5)

    # 6. GET /activity-logs as Commercial (403 Forbidden)
    l6 = s_l.get(f"{LARAVEL_BASE}/activity-logs", headers=headers_comm_l)
    n6 = s_n.get(f"{NESTJS_BASE}/activity-logs", headers=headers_comm_n)
    print_result("6. GET /activity-logs (Commercial - 403 Forbidden)", l6, n6)

    print("\nALL NOTIFICATIONS & ACTIVITY LOGS CONTRACT PARITY TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run()
