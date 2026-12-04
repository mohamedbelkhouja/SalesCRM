import requests
import json
import time

LARAVEL_BASE = "http://127.0.0.1:8000/api"
NESTJS_BASE = "http://127.0.0.1:8001/api"

def print_result(title, l_res, n_res, check_keys=None):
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

    print(f"[Laravel] Response:\n{json.dumps(l_json, indent=2, ensure_ascii=False)}")
    print(f"[NestJS]  Response:\n{json.dumps(n_json, indent=2, ensure_ascii=False)}")

    if isinstance(l_json, dict) and isinstance(n_json, dict):
        l_keys = set(l_json.keys())
        n_keys = set(n_json.keys())
        print(f"Key match: {l_keys == n_keys} (Laravel: {l_keys}, NestJS: {n_keys})")
        assert l_keys == n_keys, f"Keys mismatch! Missing in Nest: {l_keys - n_keys}, Extra in Nest: {n_keys - l_keys}"

        if check_keys:
            for k in check_keys:
                if k in l_json and k in n_json:
                    l_val = l_json[k]
                    n_val = n_json[k]
                    if isinstance(l_val, dict) and isinstance(n_val, dict):
                        assert set(l_val.keys()) == set(n_val.keys()), f"Subkeys mismatch for {k}"
                        for subk in l_val.keys():
                            l_type = type(l_val[subk]).__name__
                            n_type = type(n_val[subk]).__name__
                            print(f"  Field '{k}.{subk}': {l_val[subk]} ({l_type}) vs {n_val[subk]} ({n_type}) -> Type Match: {l_type == n_type}")
                            assert l_type == n_type, f"Type mismatch for {k}.{subk}: {l_type} vs {n_type}"
    print(">>> STATUS: PASSED (PERFECT CONTRACT MATCH)")

def run():
    print("Waiting 2s for servers to be fully ready...")
    time.sleep(2)

    s_laravel = requests.Session()
    s_laravel.headers.update({"Accept": "application/json", "Content-Type": "application/json"})
    s_nest = requests.Session()
    s_nest.headers.update({"Accept": "application/json", "Content-Type": "application/json"})

    # 1. Login Valid Credentials (admin)
    l1 = s_laravel.post(f"{LARAVEL_BASE}/login", json={"email": "admin@crm.com", "password": "admin123"})
    n1 = s_nest.post(f"{NESTJS_BASE}/login", json={"email": "admin@crm.com", "password": "admin123"})
    print_result("1. POST /login (Valid Admin Credentials)", l1, n1, check_keys=["user"])

    l_token = l1.json()["token"]
    n_token = n1.json()["token"]

    # 2. Login Invalid Credentials (wrong password)
    l2 = s_laravel.post(f"{LARAVEL_BASE}/login", json={"email": "admin@crm.com", "password": "wrongpassword"})
    n2 = s_nest.post(f"{NESTJS_BASE}/login", json={"email": "admin@crm.com", "password": "wrongpassword"})
    print_result("2. POST /login (Wrong Password - 422)", l2, n2)

    # 3. Login Deactivated Account (marc@crm.com)
    l3 = s_laravel.post(f"{LARAVEL_BASE}/login", json={"email": "marc@crm.com", "password": "comm123"})
    n3 = s_nest.post(f"{NESTJS_BASE}/login", json={"email": "marc@crm.com", "password": "comm123"})
    print_result("3. POST /login (Deactivated Account - 403)", l3, n3)
    assert "désactivé" in n3.json()["message"], "Deactivated message must contain 'désactivé'"

    # 4. GET /me (Authenticated Profile)
    l4 = s_laravel.get(f"{LARAVEL_BASE}/me", headers={"Authorization": f"Bearer {l_token}"})
    n4 = s_nest.get(f"{NESTJS_BASE}/me", headers={"Authorization": f"Bearer {n_token}"})
    print_result("4. GET /me (Profile with Bearer Token)", l4, n4, check_keys=["user"])

    # 5. GET /me without Token (Unauthenticated)
    l5 = s_laravel.get(f"{LARAVEL_BASE}/me")
    n5 = s_nest.get(f"{NESTJS_BASE}/me")
    print_result("5. GET /me (Unauthenticated - 401)", l5, n5)

    # 6. POST /logout
    l6 = s_laravel.post(f"{LARAVEL_BASE}/logout", headers={"Authorization": f"Bearer {l_token}"})
    n6 = s_nest.post(f"{NESTJS_BASE}/logout", headers={"Authorization": f"Bearer {n_token}"})
    print_result("6. POST /logout (Revoke Session)", l6, n6)

    print("\nALL AUTH CONTRACT PARITY TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run()
