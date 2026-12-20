import { documentIsTracked } from '@/lib/analytics/zones';

/**
 * Product analytics — the ONLY place the app talks to Google Tag Manager.
 *
 * Events are pushed to `window.dataLayer`; the GTM container (loaded by
 * components/analytics/gtm.tsx) forwards them to GA4. Everything here is a
 * no-op while NEXT_PUBLIC_GTM_ID is unset, so local, preview and test builds
 * send nothing — and a no-op in any document that did not start on an approved
 * storefront page.
 *
 * PRIVACY — never pass a name, phone number, email, address, order note,
 * tracking code, order id, Firebase uid or any payment identifier to track().
 * Parameters are menu/config facts (item, price, location id, service period)
 * and coarse flow state only.
 */

export type AnalyticsEvent =
  | 'spa_page_view'
  | 'pickup_order_start'
  | 'pickup_time_select'
  | 'view_item_list'
  | 'pickup_unavailable'
  | 'add_to_cart';

type ParamValue = string | number | boolean | null | undefined | ParamValue[] | { [key: string]: ParamValue };
export type AnalyticsParams = Record<string, ParamValue>;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

/**
 * True when a GTM container is configured AND this document started on an
 * approved storefront page. Staff, order-tracking and order-confirmation
 * documents never get a dataLayer at all (see lib/analytics/zones.ts).
 */
export function analyticsEnabled(): boolean {
  return documentIsTracked();
}

/** Push one event. `ecommerce` is cleared first so GA4 items never leak between events. */
export function track(event: AnalyticsEvent, params: AnalyticsParams = {}): void {
  if (!analyticsEnabled()) return;
  window.dataLayer = window.dataLayer || [];
  if ('ecommerce' in params) window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({ event, ...params });
}

// Query parameters that are safe to keep, with the shape each must have.
// Everything else is dropped: Stripe return URLs carry payment_intent /
// client_secret, and unknown parameters could carry anything.
const SAFE_QUERY_PARAMS: Record<string, RegExp> = {
  location: /^\d+$/,
  // Campaign attribution. Marketing labels, bounded so they cannot smuggle
  // free text such as an email address.
  utm_source: /^[\w.-]{1,64}$/,
  utm_medium: /^[\w.-]{1,64}$/,
  utm_campaign: /^[\w.-]{1,64}$/,
  utm_content: /^[\w.-]{1,64}$/,
  utm_term: /^[\w.-]{1,64}$/,
};

/**
 * Path with order identifiers removed. /track/<code> and
 * /order-confirmation/<orderId> identify a customer's order, so the segment is
 * replaced before the path is reported anywhere.
 */
export function redactPath(pathname: string): string {
  return pathname
    .replace(/^\/track\/.+$/, '/track/[code]')
    .replace(/^\/order-confirmation\/.+$/, '/order-confirmation/[id]')
    .replace(/^\/staff(\/.*)?$/, '/staff');
}

/** A same-origin URL reduced to a redacted path plus allow-listed query params. */
export function redactUrl(href: string): string {
  try {
    const url = new URL(href, window.location.origin);
    // Another site: its origin only. Paths on payment or sign-in hosts can
    // carry session identifiers.
    if (url.origin !== window.location.origin) return url.origin + '/';
    const kept = new URLSearchParams();
    for (const [key, shape] of Object.entries(SAFE_QUERY_PARAMS)) {
      const value = url.searchParams.get(key);
      if (value !== null && shape.test(value)) kept.set(key, value);
    }
    const query = kept.toString();
    return `${url.origin}${redactPath(url.pathname)}${query ? `?${query}` : ''}`;
  } catch {
    return '';
  }
}

// --- Pickup flow state shared between the picker and the order page ---------

let timeSelectedThisLoad = false;

/** Called when the customer picks a slot, so later events can tell it apart from a restored time. */
export function markPickupTimeSelected(): void {
  timeSelectedThisLoad = true;
}

/** 'selected' = chosen during this page load · 'saved' = restored from a previous visit. */
export function pickupTimeSource(): 'selected' | 'saved' {
  return timeSelectedThisLoad ? 'selected' : 'saved';
}
