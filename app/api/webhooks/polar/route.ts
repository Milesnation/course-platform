import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { webhooks } from "@polar-sh/sdk/2026-10";
import * as Sentry from "@sentry/nextjs";
import { getPolarWebhookSecret } from "@/lib/polar";
import {
  createProductionPolarWebhookDeps,
  hashWebhookPayload,
  processPolarWebhookEvent,
} from "@/lib/polar-webhook";

export async function POST(request: Request) {
  const secret = getPolarWebhookSecret();
  if (!secret) {
    console.error("POST /api/webhooks/polar: POLAR_WEBHOOK_SECRET is not set.");
    return NextResponse.json(
      { error: "Webhook secret not configured." },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const webhookIdHeader = request.headers.get("webhook-id") ?? "";
  const webhookTimestamp = request.headers.get("webhook-timestamp") ?? "";
  const webhookSignature = request.headers.get("webhook-signature") ?? "";

  let event: Awaited<ReturnType<typeof webhooks.validateEvent>>;
  try {
    event = await webhooks.validateEvent(
      rawBody,
      {
        "webhook-id": webhookIdHeader,
        "webhook-timestamp": webhookTimestamp,
        "webhook-signature": webhookSignature,
      },
      secret
    );
  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 403 }
      );
    }
    if (error instanceof webhooks.PolarWebhookUnknownTypeError) {
      return NextResponse.json({ received: true, ignored: true });
    }
    if (error instanceof webhooks.PolarWebhookError) {
      return NextResponse.json(
        { error: "Invalid webhook payload." },
        { status: 400 }
      );
    }
    Sentry.captureException(error, {
      tags: { area: "polar_webhook_verify" },
    });
    return NextResponse.json(
      { error: "Webhook verification failed." },
      { status: 400 }
    );
  }

  const webhookId =
    webhookIdHeader.trim() ||
    ("event_id" in event && typeof event.event_id === "string"
      ? event.event_id
      : `hash_${hashWebhookPayload(rawBody).slice(0, 32)}`);

  try {
    const result = await processPolarWebhookEvent(
      {
        webhookId,
        rawBody,
        event,
      },
      createProductionPolarWebhookDeps((userId) => {
        revalidateTag(`entitlements:${userId}`, "max");
      })
    );

    return NextResponse.json({
      received: true,
      status: result.status,
      ...(result.status === "deduplicated" ? { deduplicated: true } : {}),
    });
  } catch (error) {
    Sentry.captureException(error, {
      tags: {
        area: "polar_webhook",
        webhookId,
        eventType: event.type,
      },
    });
    console.error("POST /api/webhooks/polar failed:", {
      webhookId,
      eventType: event.type,
      error,
    });
    return NextResponse.json(
      { error: "Failed to process webhook event." },
      { status: 500 }
    );
  }
}
