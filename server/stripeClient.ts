import Stripe from 'stripe';
import { StripeSync } from 'stripe-replit-sync';

let stripeSyncInstance: StripeSync | null = null;

export async function getUncachableStripeClient(): Promise<Stripe> {
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey) {
    throw new Error(
      'Stripe secret key not found. Make sure the Stripe integration is connected and STRIPE_SECRET_KEY is set.'
    );
  }
  return new Stripe(apiKey, { apiVersion: '2025-05-28.basil' as any });
}

export function getStripeSync(): StripeSync {
  if (!stripeSyncInstance) {
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    const databaseUrl = process.env.DATABASE_URL;

    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY is required for StripeSync');
    }
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is required for StripeSync');
    }

    stripeSyncInstance = new StripeSync({
      stripeSecretKey,
      databaseUrl,
      stripeApiVersion: '2025-05-28.basil' as any,
    });
  }
  return stripeSyncInstance;
}
