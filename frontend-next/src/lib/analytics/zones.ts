import { env } from '@/lib/config/env';

/**
 * Which pages may be measured, and the rule that keeps the rest out.
 *
 * Google Tag Manager, once loaded, lives for the whole browser DOCUMENT and can
 * read that document's URL, referrer and history changes on its own — the app
 * cannot filter what a loaded container sees. So the boundary is the document:
 *
 *   - A document that starts on an approved storefront page is TRACKED: GTM
 *     loads and events are pushed.
 *   - A document that starts anywhere else is UNTRACKED for its whole life:
 *     GTM is never injected and track() does nothing.
 *   - Moving between an approved page and any other page is always a full page
 *     load, never a client-side route change, so the two never share a
 *     document. Staff pages, order tracking (/track/<code>, including Stripe's
 *     ?payment_intent=… return) and order confirmation therefore never exist
 *     in a document where GTM is running.
 *
 * APPROVED is an allow-list on purpose: a route added later is untracked until
 * someone decides otherwise.
 */
const APPROVED_EXACT = ['/', '/order', '/cart', '/checkout', '/profile', '/privacy', '/terms', '/accessibility'];
const APPROVED_PREFIXES = ['/locations'];

function normalize(pathname: string): string {
  const path = pathname.replace(/\/+$/, '');
  return path === '' ? '/' : path;
}

/** True for approved storefront pages; false for /staff, /track, /order-confirmation and anything unknown. */
export function isTrackedPath(pathname: string): boolean {
  const path = normalize(pathname);
  if (APPROVED_EXACT.includes(path)) return true;
  return APPROVED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

let documentTracked: boolean | null = null;

/**
 * Whether THIS document may be measured. Decided once, from the URL the
 * document was loaded with — not the current URL, which a client-side
 * navigation may already have changed.
 */
export function documentIsTracked(): boolean {
  if (typeof window === 'undefined' || !env.gtmId) return false;
  if (documentTracked === null) {
    const entry = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    let initialPath = window.location.pathname;
    try {
      if (entry?.name) initialPath = new URL(entry.name).pathname;
    } catch {
      // keep the current pathname
    }
    documentTracked = isTrackedPath(initialPath);
  }
  return documentTracked;
}

/** Same-origin target whose zone differs from this document's → must be a full page load. */
export function crossesAnalyticsBoundary(href: string | URL): boolean {
  // Without a container there is nothing to keep apart: behave exactly as before.
  if (typeof window === 'undefined' || !env.gtmId) return false;
  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    return isTrackedPath(url.pathname) !== documentIsTracked();
  } catch {
    return false;
  }
}

/**
 * Navigate, as a full page load when the target is on the other side of the
 * analytics boundary. Use this instead of router.push/replace wherever the
 * destination may be an excluded route: a client-side transition would first
 * render the destination inside the current document.
 */
export function navigateRespectingBoundary(
  router: { push: (href: string) => void; replace: (href: string) => void },
  href: string,
  { replace = false }: { replace?: boolean } = {},
): void {
  if (crossesAnalyticsBoundary(href)) {
    if (replace) window.location.replace(href);
    else window.location.assign(href);
    return;
  }
  if (replace) router.replace(href);
  else router.push(href);
}
