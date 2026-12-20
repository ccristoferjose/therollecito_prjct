'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { env } from '@/lib/config/env';
import { redactPath, redactUrl, track } from '@/lib/analytics/track';
import { crossesAnalyticsBoundary, documentIsTracked, isTrackedPath } from '@/lib/analytics/zones';

/**
 * Reports each approved page as `spa_page_view` with a sanitized URL: path
 * only, plus allow-listed query parameters. The GTM container should build
 * GA4's page_view from this event (page_location / page_path / page_referrer)
 * and not send automatic page views.
 */
function PageViews() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const previous = useRef<string | null>(null);

  useEffect(() => {
    // Belt and braces: the boundary below keeps excluded routes out of this
    // document, but never report one even if something slips through.
    if (!documentIsTracked() || !isTrackedPath(pathname)) return;
    const location = redactUrl(`${pathname}${query ? `?${query}` : ''}`);
    // Same sanitized URL again (StrictMode re-run, or a dropped query param)
    // is not a new page.
    if (previous.current === location) return;
    const referrer =
      previous.current ?? (document.referrer ? redactUrl(document.referrer) : '');
    previous.current = location;
    track('spa_page_view', {
      page_location: location,
      page_path: redactPath(pathname),
      page_referrer: referrer,
    });
  }, [pathname, query]);

  return null;
}

let gtmInjected = false;

/**
 * Remove query parameters that are not on the allow-list from the address bar
 * BEFORE the container loads. A loaded container reads location.href itself
 * (GA4's automatic page view does), so sanitizing only our own events would
 * still let an unexpected parameter — say an email address in a shared link —
 * reach Google. No storefront page reads any other parameter.
 */
function sanitizeAddressBar() {
  const clean = redactUrl(window.location.href);
  if (!clean) return;
  const target = `${clean}${window.location.hash}`;
  if (target !== window.location.href) {
    window.history.replaceState(window.history.state, '', target);
  }
}

/** The standard GTM bootstrap, injected by hand so it can be conditional on the document. */
function injectGtm(gtmId: string) {
  if (gtmInjected) return;
  gtmInjected = true;
  sanitizeAddressBar();
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  document.head.appendChild(script);
}

/**
 * Forces a full page load whenever a navigation would cross between approved
 * storefront pages and everything else (see lib/analytics/zones.ts), in both
 * directions, so the two never share a document:
 *
 *   1. Link clicks are caught before Next's router sees them.
 *   2. history.pushState / replaceState are wrapped as a safety net for
 *      programmatic navigations that were not routed through
 *      navigateRespectingBoundary(). The URL of the current document is never
 *      changed to one from the other zone — which is what a loaded container
 *      would otherwise observe as a history change.
 *
 * Installed before GTM is injected, so GTM's own history listeners sit on top
 * of the wrapped functions.
 */
function installBoundary() {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!anchor || anchor.hasAttribute('download')) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (!crossesAnalyticsBoundary(anchor.href)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.location.assign(anchor.href);
  };
  document.addEventListener('click', onClick, true);

  const { pushState, replaceState } = window.history;
  window.history.pushState = function (state, unused, url) {
    if (url != null && crossesAnalyticsBoundary(url)) {
      window.location.assign(String(url));
      return;
    }
    return pushState.call(this, state, unused, url);
  };
  window.history.replaceState = function (state, unused, url) {
    if (url != null && crossesAnalyticsBoundary(url)) {
      window.location.replace(String(url));
      return;
    }
    return replaceState.call(this, state, unused, url);
  };

  return () => {
    document.removeEventListener('click', onClick, true);
    window.history.pushState = pushState;
    window.history.replaceState = replaceState;
  };
}

/**
 * Google Tag Manager, restricted to approved storefront pages.
 *
 * Does nothing at all unless NEXT_PUBLIC_GTM_ID is set (production only). With
 * an id, the navigation boundary is installed in every document, and GTM is
 * injected only into documents that started on an approved page.
 */
export default function GoogleTagManager() {
  const gtmId = env.gtmId;

  useEffect(() => {
    if (!gtmId) return;
    const removeBoundary = installBoundary();
    if (documentIsTracked()) injectGtm(gtmId);
    return removeBoundary;
  }, [gtmId]);

  if (!gtmId) return null;
  return (
    // useSearchParams needs a Suspense boundary so pages stay prerenderable.
    <Suspense fallback={null}>
      <PageViews />
    </Suspense>
  );
}
