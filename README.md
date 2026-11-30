# Microsoft + Stripe Suite

Modern, PCI-DSS compliant payment integrations bridging **Microsoft Teams**, **Power Platform**, **Azure Functions**, and **Stripe**.

## Included Projects
- `stripe-teams-bot/`: Microsoft Teams Bot & Azure Functions (`createCheckoutSession`, `stripeWebhook`) using Adaptive Cards v1.5 and Stripe Checkout.
- `powerapps-stripe-connector/`: Trimmed OpenAPI 2.0 Custom Connector for Power Apps & Power Automate with Stripe Connect OAuth 2.0.
- `stripe-webhook-validator-action/`: GitHub Action (`node20`) for validating Stripe webhook signatures against Azure endpoints in CI/CD.
- `test_stripe_connectivity.py`: Environment and connectivity verification script.

## Quick Start
```bash
python test_stripe_connectivity.py
```
