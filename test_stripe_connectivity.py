import os
import sys

def main():
    stripe_key = os.getenv("STRIPE_SECRET_KEY")
    azure_kv = os.getenv("AZURE_KEY_VAULT_URL")
    print("=== Microsoft-Stripe Suite Connectivity Check ===")
    print(f"STRIPE_SECRET_KEY configured: {'YES' if stripe_key else 'NO (set env var)'}")
    print(f"AZURE_KEY_VAULT_URL configured: {'YES' if azure_kv else 'NO (set env var)'}")
    if not stripe_key:
        print("Tip: Export STRIPE_SECRET_KEY=sk_test_... to run live API checks.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
