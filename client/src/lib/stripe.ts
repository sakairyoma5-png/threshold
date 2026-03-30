import { loadStripe, type Stripe } from '@stripe/stripe-js';

let stripePromiseInstance: Promise<Stripe | null> | null = null;

export async function getStripePublishableKey(): Promise<string | null> {
  try {
    const res = await fetch('/api/stripe/publishable-key');
    if (!res.ok) return null;
    const data = await res.json();
    return data.publishableKey || null;
  } catch {
    return null;
  }
}

export function getStripePromise(): Promise<Stripe | null> {
  if (!stripePromiseInstance) {
    stripePromiseInstance = getStripePublishableKey().then((key) => {
      if (!key) return null;
      return loadStripe(key);
    });
  }
  return stripePromiseInstance;
}
