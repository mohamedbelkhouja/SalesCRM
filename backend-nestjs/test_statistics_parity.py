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

    print(f"[Laravel] Response:\n{json.dumps(l_json, indent=2, ensure_ascii=False)[:300]}...")
    print(f"[NestJS]  Response:\n{json.dumps(n_json, indent=2, ensure_ascii=False)[:300]}...")

    if isinstance(l_json, dict) and isinstance(n_json, dict):
        l_keys = set(l_json.keys())
        n_keys = set(n_json.keys())
        print(f"Key match: {l_keys == n_keys} (Laravel: {l_keys}, NestJS: {n_keys})")
        assert l_keys == n_keys, f"Keys mismatch! Missing: {l_keys - n_keys}, Extra: {n_keys - l_keys}"

        # 1. Summary comparison
        if "summary" in l_json:
            assert set(l_json["summary"].keys()) == set(n_json["summary"].keys()), "Summary keys mismatch"
            print("Summary Match:", l_json["summary"] == n_json["summary"])
            assert l_json["summary"] == n_json["summary"], f"Summary values mismatch! L={l_json['summary']}, N={n_json['summary']}"

        # 2. Period Data comparison
        if "period_data" in l_json:
            print("Period Data Length:", len(l_json["period_data"]), len(n_json["period_data"]))
            assert len(l_json["period_data"]) == len(n_json["period_data"])
            assert l_json["period_data"] == n_json["period_data"], "Period data mismatch"

        # 3. Region Data comparison
        if "region_data" in l_json:
            # Sort by name for robust comparison
            l_regions = sorted(l_json["region_data"], key=lambda x: x["name"])
            n_regions = sorted(n_json["region_data"], key=lambda x: x["name"])
            print("Region Data Match:", l_regions == n_regions)
            assert l_regions == n_regions, f"Region data mismatch: {l_regions} vs {n_regions}"

        # 4. Commercial Data comparison
        if "commercial_data" in l_json:
            l_comm = sorted(l_json["commercial_data"], key=lambda x: x["name"])
            n_comm = sorted(n_json["commercial_data"], key=lambda x: x["name"])
            print("Commercial Data Match:", l_comm == n_comm)
            assert l_comm == n_comm, f"Commercial data mismatch: {l_comm} vs {n_comm}"

        # 5. Service Data comparison
        if "service_data" in l_json:
            l_serv = sorted(l_json["service_data"], key=lambda x: x["name"])
            n_serv = sorted(n_json["service_data"], key=lambda x: x["name"])
            print("Service Data Match:", l_serv == n_serv)
            assert l_serv == n_serv, f"Service data mismatch: {l_serv} vs {n_serv}"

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

    # 1. GET /statistics as Admin (Global metrics)
    l1 = s_l.get(f"{LARAVEL_BASE}/statistics", headers=headers_admin_l)
    n1 = s_n.get(f"{NESTJS_BASE}/statistics", headers=headers_admin_n)
    print_result("1. GET /statistics (Admin Global)", l1, n1)

    # 2. GET /statistics as Commercial (Scoped metrics)
    l2 = s_l.get(f"{LARAVEL_BASE}/statistics", headers=headers_comm_l)
    n2 = s_n.get(f"{NESTJS_BASE}/statistics", headers=headers_comm_n)
    print_result("2. GET /statistics (Commercial Jean Scoped)", l2, n2)

    # 3. GET /statistics with service_id filter
    l3 = s_l.get(f"{LARAVEL_BASE}/statistics?service_id=2", headers=headers_admin_l)
    n3 = s_n.get(f"{NESTJS_BASE}/statistics?service_id=2", headers=headers_admin_n)
    print_result("3. GET /statistics?service_id=2 (Filtered)", l3, n3)

    # 4. GET /statistics with region filter
    l4 = s_l.get(f"{LARAVEL_BASE}/statistics?region=route+Tunis", headers=headers_admin_l)
    n4 = s_n.get(f"{NESTJS_BASE}/statistics?region=route+Tunis", headers=headers_admin_n)
    print_result("4. GET /statistics?region=route+Tunis (Filtered)", l4, n4)

    print("\nALL STATISTICS CONTRACT PARITY TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run()
