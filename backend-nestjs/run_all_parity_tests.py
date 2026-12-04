import subprocess
import sys

scripts = [
    "test_auth_parity.py",
    "test_users_services_parity.py",
    "test_clients_parity.py",
    "test_contacts_rappels_rdv_parity.py",
    "test_notifications_activity_logs_parity.py",
    "test_statistics_parity.py",
    "test_scheduler_parity.py"
]

print("=================================================================")
print("RUNNING COMPLETE SALES CRM BACKEND CONTRACT PARITY SUITE")
print("=================================================================")

for s in scripts:
    print(f"\n---> RUNNING: {s}")
    res = subprocess.run([sys.executable, s], capture_output=True, text=True)
    if res.returncode != 0:
        print(f"FAILED: {s}")
        print("STDOUT:\n", res.stdout)
        print("STDERR:\n", res.stderr)
        sys.exit(1)
    else:
        print(f"PASSED: {s}")

print("\n=================================================================")
print("ALL 7 MODULES PASSED WITH 100% PARITY AGAINST LARAVEL BACKEND!")
print("=================================================================")
