const crypto = require('crypto');

async function run() {
  const endpointUrl = process.env.INPUT_ENDPOINT_URL;
  const webhookSecret = process.env.INPUT_WEBHOOK_SECRET;

  if (!endpointUrl || !webhookSecret) {
    console.error('Missing endpoint_url or webhook_secret');
    process.exit(1);
  }

  const payload = JSON.stringify({
    id: 'evt_test_webhook_validator',
    type: 'checkout.session.completed',
    created: Math.floor(Date.now() / 1000)
  });

  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payload}`;
  const signature = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload)
    .digest('hex');

  const stripeSignature = `t=${timestamp},v1=${signature}`;

  const res = await fetch(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'stripe-signature': stripeSignature
    },
    body: payload
  });

  console.log(`Webhook endpoint responded with status: ${res.status}`);
  if (!res.ok) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
