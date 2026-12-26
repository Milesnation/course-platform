import { createPolar, type Environment } from "@polar-sh/sdk/2026-10";

export function getPolarAccessToken(): string {
  return process.env.POLAR_ACCESS_TOKEN?.trim() ?? "";
}

export function getPolarWebhookSecret(): string {
  return process.env.POLAR_WEBHOOK_SECRET?.trim() ?? "";
}

export function getPolarEnvironment(): Environment {
  return process.env.POLAR_ENVIRONMENT?.trim() === "production"
    ? "production"
    : "sandbox";
}

export function getPolarMonthlyProductId(): string {
  return process.env.POLAR_MONTHLY_PRODUCT_ID?.trim() ?? "";
}

export function getPolarLifetimeProductId(): string {
  return process.env.POLAR_LIFETIME_PRODUCT_ID?.trim() ?? "";
}

export function getPolarOrganizationSlug(): string {
  return process.env.POLAR_ORGANIZATION_SLUG?.trim() ?? "";
}

export function isPolarConfigured(): boolean {
  return Boolean(getPolarAccessToken());
}

export function getAppUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function getPolarCustomerDashboardUrl(
  polarCustomerId?: string | null
): string {
  const base =
    getPolarEnvironment() === "production"
      ? "https://polar.sh"
      : "https://sandbox.polar.sh";
  const org = getPolarOrganizationSlug();
  if (org && polarCustomerId) {
    return `${base}/dashboard/${encodeURIComponent(org)}/customers/${encodeURIComponent(polarCustomerId)}`;
  }
  if (org) {
    return `${base}/dashboard/${encodeURIComponent(org)}/customers`;
  }
  return base;
}

type PolarClient = ReturnType<typeof createPolar>;

let cachedClient: PolarClient | null = null;
let cachedKey = "";

export function getPolarClient(): PolarClient {
  const accessToken = getPolarAccessToken();
  if (!accessToken) {
    throw new Error(
      "POLAR_ACCESS_TOKEN is not configured. Add your Polar access token to .env."
    );
  }
  const environment = getPolarEnvironment();
  const cacheKey = `${environment}:${accessToken}`;
  if (!cachedClient || cachedKey !== cacheKey) {
    cachedClient = createPolar({
      accessToken,
      environment,
      timeout: 15,
    });
    cachedKey = cacheKey;
  }
  return cachedClient;
}

/**
 * Extracts a fixed USD price in cents from a Polar Product's `prices` array.
 */
export function extractPolarProductPriceCents(product: {
  prices?: Array<{
    amount_type?: string;
    price_amount?: number;
    is_archived?: boolean;
  }>;
}): number | null {
  const prices = product.prices ?? [];
  const activeFixed =
    prices.find(
      (p) =>
        !p.is_archived &&
        p.amount_type === "fixed" &&
        typeof p.price_amount === "number"
    ) ??
    prices.find(
      (p) => p.amount_type === "fixed" && typeof p.price_amount === "number"
    );

  if (activeFixed && typeof activeFixed.price_amount === "number") {
    return Math.max(0, Math.round(activeFixed.price_amount));
  }
  return null;
}
