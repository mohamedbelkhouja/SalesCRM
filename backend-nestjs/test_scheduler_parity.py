import requests
import json
import subprocess
import time

LARAVEL_BASE = "http://127.0.0.1:8000/api"
NESTJS_BASE = "http://127.0.0.1:8001/api"

def run():
    s_l = requests.Session()
    s_l.headers.update({"Accept": "application/json", "Content-Type": "application/json"})
    s_n = requests.Session()
    s_n.headers.update({"Accept": "application/json", "Content-Type": "application/json"})

    # Admin tokens
    admin_l_token = s_l.post(f"{LARAVEL_BASE}/login", json={"email": "admin@crm.com", "password": "admin123"}).json()["token"]
    admin_n_token = s_n.post(f"{NESTJS_BASE}/login", json={"email": "admin@crm.com", "password": "admin123"}).json()["token"]

    # Commercial tokens
    comm_n_token = s_n.post(f"{NESTJS_BASE}/login", json={"email": "jean@crm.com", "password": "comm123"}).json()["token"]

    headers_admin_n = {"Authorization": f"Bearer {admin_n_token}"}
    headers_comm_n = {"Authorization": f"Bearer {comm_n_token}"}

    # 1. Test check-schedules as Admin (NestJS)
    print("Testing NestJS /api/check-schedules as Admin...")
    res_admin = s_n.post(f"{NESTJS_BASE}/check-schedules", headers=headers_admin_n)
    print("Status:", res_admin.status_code)
    print("Response:", res_admin.json())
    assert res_admin.status_code == 201, f"Expected 201, got {res_admin.status_code}"
    assert "results" in res_admin.json(), "Missing results key in response"

    # 2. Test check-schedules as Commercial (Must be 403 Forbidden)
    print("\nTesting NestJS /api/check-schedules as Commercial (Forbidden)...")
    res_comm = s_n.post(f"{NESTJS_BASE}/check-schedules", headers=headers_comm_n)
    print("Status:", res_comm.status_code)
    print("Response:", res_comm.json())
    assert res_comm.status_code == 403, f"Expected 403, got {res_comm.status_code}"

    # 3. Test Laravel artisan command
    print("\nTesting Laravel php artisan crm:check-schedules...")
    out = subprocess.check_output(
        "php artisan crm:check-schedules",
        shell=True,
        cwd=r"C:\Users\Mohamed\.gemini\antigravity\scratch\sales_crm\backend"
    ).decode("utf-8", errors="ignore")
    print("Laravel output:\n", out)
    assert "Vérification terminée" in out or "0 alertes" in out, "Laravel check-schedules failed"

    print("\nALL SCHEDULER TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run()
