import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-06-20",
});

/**
 * Builds an Adaptive Card v1.5 for Stripe Checkout hand-off (PCI-DSS compliant).
 * Never collects raw card data inside Teams; uses Action.OpenUrl to launch Stripe Checkout.
 */
export function buildCheckoutAdaptiveCard(checkoutUrl: string, planName: string, amountFormatted: string) {
  return {
    type: "AdaptiveCard",
    $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
    version: "1.5",
    body: [
      {
        type: "TextBlock",
        text: `Upgrade to ${planName}`,
        weight: "Bolder",
        size: "Medium",
      },
      {
        type: "TextBlock",
        text: `Amount: ${amountFormatted} — Securely processed via Stripe Checkout.`,
        wrap: true,
      },
    ],
    actions: [
      {
        type: "Action.OpenUrl",
        title: "Pay Securely with Stripe",
        url: checkoutUrl,
      },
    ],
  };
}

export async function createCheckoutSession(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  try {
    const body = (await request.json()) as { priceId: string; tenantId: string; userId: string; conversationId: string };
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: body.priceId, quantity: 1 }],
      success_url: process.env.STRIPE_SUCCESS_URL || "https://teams.microsoft.com",
      cancel_url: process.env.STRIPE_CANCEL_URL || "https://teams.microsoft.com",
      client_reference_id: body.tenantId,
      metadata: {
        teamsUserId: body.userId,
        teamsConversationId: body.conversationId,
      },
    });

    const card = buildCheckoutAdaptiveCard(session.url || "", "Pro Plan", "$79/mo");
    return { status: 200, jsonBody: { sessionId: session.id, checkoutUrl: session.url, adaptiveCard: card } };
  } catch (err: any) {
    context.error(`Checkout session creation failed: ${err.message}`);
    return { status: 500, jsonBody: { error: err.message } };
  }
}

export async function stripeWebhook(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const sig = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

  if (!sig || !webhookSecret) {
    return { status: 400, jsonBody: { error: "Missing stripe-signature or webhook secret" } };
  }

  try {
    const rawBody = await request.text();
    const event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);

    context.log(`Verified Stripe event: ${event.type} (${event.id})`);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const conversationId = session.metadata?.teamsConversationId;
      context.log(`Payment completed for Teams conversation: ${conversationId}. Triggering proactive card update.`);
      // TODO: Send proactive Adaptive Card replacement ("Paid / Receipt View") via Bot Framework REST API
    }

    return { status: 200, jsonBody: { received: true, eventId: event.id } };
  } catch (err: any) {
    context.error(`Webhook signature verification failed: ${err.message}`);
    return { status: 400, jsonBody: { error: `Webhook Error: ${err.message}` } };
  }
}

app.http("createCheckoutSession", {
  methods: ["POST"],
  authLevel: "function",
  handler: createCheckoutSession,
});

app.http("stripeWebhook", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: stripeWebhook,
});
