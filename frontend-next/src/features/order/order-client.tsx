'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShoppingBag, Plus, MapPin, RefreshCw, Clock, AlertTriangle } from 'lucide-react';
import { useLang } from '@/providers/lang-provider';
import { useAnnounce } from '@/providers/announcer-provider';
import { fmt } from '@/lib/i18n';
import { useFetch } from '@/lib/hooks/use-fetch';
import { useCart } from '@/providers/cart-provider';
import { usePickup } from '@/providers/pickup-provider';
import PickupPicker, { type PickupPickerHandle } from '@/features/service-period/pickup-picker';
import { pickupTimeSource, track } from '@/lib/analytics/track';
import type { PickupMenuData } from '@/features/service-period/types';
import { formatCurrency } from '@/lib/utils/format';
import Card from '@/components/ui/card';
import Button, { buttonVariants } from '@/components/ui/button';
import Badge from '@/components/ui/badge';
import Modal from '@/components/ui/modal';
import Spinner from '@/components/ui/spinner';
import EmptyState from '@/components/ui/empty-state';
import type { Location, MenuItem, MenuItemOptionValue } from '@/lib/types';

const ORDER_PATH = '/order';

export default function OrderClient() {
  const { t } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlLocationId = searchParams.get('location');

  const { data: locations } = useFetch<Location[]>('/locations');
  const { addItem, itemCount, total, setLocation, locationId: cartLocationId } = useCart();
  const { pickupTime, hydrated: pickupHydrated, unavailable, revalidate } = usePickup();
  const pickerRef = useRef<PickupPickerHandle>(null);
  const announce = useAnnounce();

  const [pendingLocationId, setPendingLocationId] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<MenuItemOptionValue[]>([]);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  // Continuous menu: every category is rendered as its own section, one after
  // another, so reaching the end of "Coffees" simply continues into the next
  // category. The chips jump to a section and follow the scroll position.
  const sectionRefs = useRef(new Map<number, HTMLElement>());
  const chipRefs = useRef(new Map<number, HTMLButtonElement>());
  const chipBarRef = useRef<HTMLDivElement>(null);
  // While a chip-initiated smooth scroll is running, the scroll spy must not
  // fight it by highlighting every category it passes.
  const jumpingUntil = useRef(0);
  // One add per opening of the item dialog: a second activation before the
  // dialog has closed must not add (or report) the item twice.
  const addLocked = useRef(false);

  const effectiveLocationId = urlLocationId ? Number(urlLocationId) : cartLocationId;

  const setLocationParam = (locId: number | null, replace = false) => {
    const url = locId ? `${ORDER_PATH}?location=${locId}` : ORDER_PATH;
    if (replace) router.replace(url);
    else router.push(url);
  };

  // URL location differs from a non-empty cart → confirm; otherwise adopt it.
  useEffect(() => {
    if (urlLocationId && cartLocationId && Number(urlLocationId) !== cartLocationId && itemCount > 0) {
      setPendingLocationId(Number(urlLocationId));
    } else if (urlLocationId && (!cartLocationId || Number(urlLocationId) === cartLocationId)) {
      if (Number(urlLocationId) !== cartLocationId) setLocation(Number(urlLocationId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlLocationId]);

  // Cart has a saved location but URL doesn't → reflect it in the URL.
  useEffect(() => {
    if (!urlLocationId && cartLocationId) setLocationParam(cartLocationId, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The SELECTED PICKUP TIME — not the current clock — decides which service
  // period applies and therefore which menu loads, so a time is REQUIRED: no
  // menu is requested until the customer has one. (Asking without a time
  // resolves against "now", which no period with a prep time can satisfy — it
  // used to greet every first-time visitor with "No menu at that pickup time".)
  // A closed time returns 400 with a displayable message.
  const {
    data: menuData,
    loading,
    error: menuError,
    errorStatus: menuErrorStatus,
    refetch: refetchMenu,
  } = useFetch<PickupMenuData>(
    effectiveLocationId && pickupTime
      ? `/menu/location/${effectiveLocationId}/pickup?pickupTime=${encodeURIComponent(pickupTime)}`
      : null,
  );

  // --- Analytics (no-ops unless a GTM container is configured) --------------

  // Entry into pickup ordering: once per load of this page, after the saved
  // pickup time has been read so `time_source` is accurate.
  const startTracked = useRef(false);
  useEffect(() => {
    if (!pickupHydrated || startTracked.current) return;
    startTracked.current = true;
    track('pickup_order_start', {
      location_id: effectiveLocationId ?? 'none',
      time_source: pickupTime ? 'saved' : 'none',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupHydrated]);

  // Menu displayed: once per menu actually loaded with something to order.
  const listTracked = useRef<PickupMenuData | null>(null);
  useEffect(() => {
    if (!menuData || menuError || listTracked.current === menuData) return;
    const count = menuData.items?.length ?? 0;
    if (count === 0) return;
    listTracked.current = menuData;
    track('view_item_list', {
      item_list_id: menuData.period ? String(menuData.period.id) : 'none',
      item_list_name: menuData.period?.menu_name ?? 'none',
      location_id: effectiveLocationId,
      item_count: count,
      time_source: pickupTimeSource(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuData, menuError]);

  // The chosen/saved time has no menu (closed, or it has passed).
  useEffect(() => {
    if (!menuError || menuErrorStatus !== 400) return;
    track('pickup_unavailable', { stage: 'menu_closed', location_id: effectiveLocationId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuError, menuErrorStatus, pickupTime]);

  // Cart items are re-checked whenever the time changes (PickupProvider) and
  // on the cart page. After a reload nothing has checked yet, so do it once
  // here — otherwise the warning below would silently vanish.
  const revalidatedOnce = useRef(false);
  useEffect(() => {
    if (!pickupHydrated || revalidatedOnce.current || itemCount === 0 || !pickupTime) return;
    revalidatedOnce.current = true;
    void revalidate();
  }, [pickupHydrated, itemCount, pickupTime, revalidate]);

  // Keep the selected category valid for the menu currently loaded.
  //
  // Only initialising when activeCategory is null was wrong once the menu could
  // change underneath it: changing the pickup time swaps to another service
  // period's menu, whose category ids are completely different. The stale id
  // then matched no item, so the page rendered the new menu's category chips
  // with none selected and "No items available" below them.
  useEffect(() => {
    const cats = menuData?.categories;
    if (!cats?.length) return;
    if (!cats.some((c) => c.id === activeCategory)) {
      setActiveCategory(cats[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuData]);

  // Scroll spy: the active chip is the last section whose top has passed the
  // sticky header + chip bar. rAF-throttled; passive listener.
  useEffect(() => {
    const cats = menuData?.categories;
    if (!cats?.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (Date.now() < jumpingUntil.current) return;
      const offset = (chipBarRef.current?.getBoundingClientRect().bottom ?? 0) + 24;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = cats[0].id;
      for (const cat of cats) {
        const el = sectionRefs.current.get(cat.id);
        if (el && el.getBoundingClientRect().top <= offset) current = cat.id;
      }
      // A short last category may never reach the top: at the very bottom of
      // the page it is the one being read.
      if (atBottom) current = cats[cats.length - 1].id;
      setActiveCategory((prev) => (prev === current ? prev : current));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [menuData]);

  // Keep the active chip visible inside the horizontally scrolling chip bar.
  // scrollTo on the bar (not scrollIntoView) so the page itself never moves.
  useEffect(() => {
    if (activeCategory == null) return;
    const bar = chipBarRef.current;
    const chip = chipRefs.current.get(activeCategory);
    if (!bar || !chip) return;
    const left = chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [activeCategory]);

  const jumpToCategory = useCallback((categoryId: number) => {
    const el = sectionRefs.current.get(categoryId);
    if (!el) return;
    setActiveCategory(categoryId);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    jumpingUntil.current = Date.now() + (reduceMotion ? 50 : 800);
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    // Move keyboard / screen-reader focus to the category heading too.
    el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, []);

  function confirmLocationChange() {
    if (pendingLocationId !== null) setLocation(pendingLocationId);
    setPendingLocationId(null);
    setActiveCategory(null);
  }
  function cancelLocationChange() {
    setLocationParam(cartLocationId, true);
    setPendingLocationId(null);
  }
  function handleLocationPick(locId: number) {
    if (cartLocationId && locId !== cartLocationId && itemCount > 0) {
      setPendingLocationId(locId);
      setLocationParam(locId);
    } else {
      setLocation(locId);
      setLocationParam(locId);
    }
  }

  const currentLocationName = (locations || []).find((l) => l.id === effectiveLocationId)?.name;

  // No location chosen → location picker.
  if (!effectiveLocationId) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-bold text-text">{t.menu.chooseLocation}</h1>
        <p className="mt-1 text-text-secondary">{t.menu.chooseLocationDesc}</p>
        {locations && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {locations.map((loc) => (
              <Card key={loc.id} className="relative cursor-pointer transition-colors hover:border-primary focus-within:border-primary">
                <h2 className="font-semibold text-text">
                  <button
                    type="button"
                    onClick={() => handleLocationPick(loc.id)}
                    aria-describedby={`loc-${loc.id}-address`}
                    className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                  >
                    {loc.name}
                  </button>
                </h2>
                <p id={`loc-${loc.id}-address`} className="mt-1 text-sm text-text-secondary">
                  {loc.address}, {loc.city}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Full-page spinner only until the saved pickup time has been read: before
  // that we cannot tell "returning customer" from "needs to choose a time",
  // and guessing flashes the wrong screen.
  //
  // Menu loads — the first one included — only swap the menu area. A full-page
  // spinner there unmounts the pickup picker while its dialog is closing, so
  // keyboard focus has nowhere to return to and falls back to the top of the
  // page (WCAG 2.4.3).
  const needsTime = pickupHydrated && !pickupTime;
  if (!pickupHydrated) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" label={t.pickup.loadingMenu} />
      </div>
    );
  }
  const refreshing = !needsTime && loading;
  // Without a time, or after a failed request, a previously loaded menu is
  // stale — it belongs to another pickup time and must not be shown.
  const showMenu = !needsTime && !refreshing && !menuError;
  // 400 = the server resolved no service period for that time (closed or
  // passed). Anything else is a failure to load, which a retry can fix.
  const timeClosed = !!menuError && menuErrorStatus === 400;

  const categories = (showMenu && menuData?.categories) || [];
  const items = (showMenu && menuData?.items) || [];
  const options = menuData?.options || [];
  const optionValues = menuData?.optionValues || [];

  // Each category's items, in menu order. Categories with no items are skipped.
  const sections = categories
    .map((cat) => ({ cat, items: items.filter((i) => i.category_id === cat.id) }))
    .filter((section) => section.items.length > 0);
  const getItemOptions = (itemId: number) => options.filter((o) => o.item_id === itemId);
  const getOptionValues = (optionId: number) => optionValues.filter((v) => v.item_option_id === optionId);

  function handleAddToCart() {
    if (!selectedItem || addLocked.current) return;
    addLocked.current = true;
    addItem(selectedItem, selectedOptions, 1);
    // Reported here and nowhere else: exactly one event per item actually
    // added. Closing the dialog any other way never reaches this line.
    const unitPrice =
      selectedItem.price + selectedOptions.reduce((s, o) => s + (o.price_modifier || 0), 0);
    track('add_to_cart', {
      location_id: effectiveLocationId,
      service_period: menuData?.period?.name ?? 'none',
      ecommerce: {
        currency: 'USD',
        value: unitPrice,
        items: [
          {
            item_id: String(selectedItem.id),
            item_name: selectedItem.name,
            item_category:
              categories.find((c) => c.id === selectedItem.category_id)?.name ?? 'none',
            item_variant: selectedOptions.map((o) => o.name).join(', ') || undefined,
            price: unitPrice,
            quantity: 1,
          },
        ],
      },
    });
    // The dialog closes and focus returns to the card, so nothing on screen
    // near focus says it worked; the header badge changes out of view.
    const n = itemCount + 1;
    announce(fmt(n === 1 ? t.a11y.addedToCartOne : t.a11y.addedToCart, { name: selectedItem.name, n }));
    setSelectedItem(null);
    setSelectedOptions([]);
  }
  function toggleOption(value: MenuItemOptionValue) {
    setSelectedOptions((prev) =>
      prev.find((o) => o.id === value.id) ? prev.filter((o) => o.id !== value.id) : [...prev, value],
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Modal open={pendingLocationId !== null} onClose={cancelLocationChange} title={t.menu.changeLocation}>
        <div className="space-y-4">
          <p className="text-sm text-text">{t.menu.changeLocationWarn}</p>
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={cancelLocationChange}>
              {t.menu.keepCurrent}
            </Button>
            <Button type="button" variant="accent" className="flex-1" onClick={confirmLocationChange}>
              <RefreshCw size={14} aria-hidden="true" /> {t.menu.changeConfirm}
            </Button>
          </div>
        </div>
      </Modal>

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">{t.menu.title}</h1>
          {currentLocationName && (
            <div className="mt-0.5 flex items-center gap-2">
              <MapPin size={14} className="text-primary" aria-hidden="true" />
              <span className="text-sm font-medium text-primary-dark">{currentLocationName}</span>
              <button
                type="button"
                aria-label={`${t.menu.change}: ${t.menu.chooseLocation}`}
                onClick={() => {
                  if (itemCount === 0) setLocation(null);
                  setLocationParam(null);
                }}
                className="text-xs text-text-secondary underline hover:text-text"
              >
                {t.menu.change}
              </button>
            </div>
          )}
        </div>
        {itemCount > 0 && (
          <Link href="/cart" className={buttonVariants({ variant: 'accent', size: 'md' })}>
            <ShoppingBag size={16} aria-hidden="true" />
            {t.nav.cart} ({itemCount}) &middot; {formatCurrency(total)}
          </Link>
        )}
      </div>

      {/* Selected pickup time sits directly above the menu, because changing
          it can change what is available. */}
      {effectiveLocationId && (
        <div className="mb-6">
          <PickupPicker
            ref={pickerRef}
            locationId={effectiveLocationId}
            menuName={showMenu ? menuData?.period?.menu_name : undefined}
            requireSelection
            // This page renders its own warning below: it has actions and
            // survives navigation, which the picker's one-off notice does not.
            showConflictWarning={false}
          />
        </div>
      )}

      {/* Cart items that are not served at the current pickup time. Driven by
          the provider, so it is still here after a trip to the cart and back. */}
      {unavailable.length > 0 && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-lg border border-warning bg-warning/10 px-4 py-3 text-sm"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t.pickup.conflictTitle}</p>
            <p className="break-words text-text-secondary">
              {unavailable.map((u) => u.item_name).join(', ')}
            </p>
            <p className="mt-1 text-text-secondary">{t.pickup.conflictHint}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/cart"
                className={buttonVariants({ variant: 'primary', size: 'sm', className: 'min-h-11 px-4' })}
              >
                {t.pickup.reviewCart}
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 px-4"
                aria-haspopup="dialog"
                onClick={() => pickerRef.current?.open()}
              >
                {t.pickup.changeTime}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* No time yet: the one thing to do next, stated once, with one button. */}
      {needsTime && (
        <EmptyState
          icon={Clock}
          title={t.pickup.needTimeTitle}
          description={t.pickup.needTimeDesc}
          action={
            <Button
              type="button"
              variant="accent"
              size="lg"
              aria-haspopup="dialog"
              onClick={() => pickerRef.current?.open()}
            >
              {t.pickup.needTimeTitle}
            </Button>
          }
        />
      )}

      {refreshing && (
        <div className="flex justify-center py-20">
          <Spinner size="lg" label={t.pickup.loadingMenu} />
        </div>
      )}

      {/* The chosen time has no menu (closed, or it has passed): say so and
          hand over the way out, rather than a bare error. */}
      {!needsTime && !refreshing && timeClosed && (
        <EmptyState
          icon={Clock}
          title={t.pickup.closedTitle}
          description={t.pickup.closedDesc}
          action={
            <Button
              type="button"
              variant="accent"
              size="lg"
              aria-haspopup="dialog"
              onClick={() => pickerRef.current?.open()}
            >
              {t.pickup.chooseAnother}
            </Button>
          }
        />
      )}

      {/* The menu request itself failed — a different problem with a different fix. */}
      {!needsTime && !refreshing && menuError && !timeClosed && (
        <EmptyState
          icon={Clock}
          title={t.pickup.menuErrorTitle}
          description={t.pickup.loadErrorHint}
          action={
            <Button type="button" variant="accent" size="lg" onClick={() => void refetchMenu()}>
              {t.pickup.tryAgain}
            </Button>
          }
        />
      )}

      {/* Category chips: sticky under the site header (h-16), so they stay in
          reach while scrolling the whole menu. They jump to a section; the
          highlighted chip follows whichever section is being read. */}
      {!refreshing && sections.length > 1 && (
        <nav
          aria-label={t.a11y.categories}
          className="sticky top-16 z-30 -mx-4 mb-6 border-b border-border/60 bg-background/95 px-4 py-3 backdrop-blur"
        >
          <div ref={chipBarRef} className="flex gap-2 overflow-x-auto">
            {sections.map(({ cat }) => (
              <button
                key={cat.id}
                ref={(el) => {
                  if (el) chipRefs.current.set(cat.id, el);
                  else chipRefs.current.delete(cat.id);
                }}
                type="button"
                aria-current={activeCategory === cat.id ? 'true' : undefined}
                onClick={() => jumpToCategory(cat.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-primary text-white'
                    : 'border border-border bg-surface text-text-secondary hover:border-primary/40'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </nav>
      )}

      {!showMenu ? null : sections.length === 0 ? (
        <EmptyState title={t.menu.noItems} description={t.menu.noItemsDesc} />
      ) : (
        <div className="space-y-10">
          {sections.map(({ cat, items: catItems }) => (
            <section
              key={cat.id}
              ref={(el) => {
                if (el) sectionRefs.current.set(cat.id, el);
                else sectionRefs.current.delete(cat.id);
              }}
              aria-labelledby={`menu-cat-${cat.id}`}
              // Lands below the sticky header + chip bar when jumped to.
              className="scroll-mt-36"
            >
              <h2
                id={`menu-cat-${cat.id}`}
                tabIndex={-1}
                className="mb-4 text-xl font-bold text-primary-dark focus:outline-none"
              >
                {cat.name}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {catItems.map((item) => (
                  <Card
                    key={item.id}
                    className="relative cursor-pointer transition-colors hover:border-primary/40 focus-within:border-primary/40"
                  >
                    {/* 4:3 of the card width rather than a fixed height. At the 2-up
                        breakpoint a card is ~480px wide, so the old h-32 letterboxed
                        every photo to roughly 3.75:1 and cropped the food out. */}
                    <div className="mb-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-primary-light to-primary/10">
                      {item.image_url ? (
                        // alt="": the product name is the heading right below, so
                        // repeating it here would make screen readers read it twice.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="text-4xl" aria-hidden="true">🥐</span>
                      )}
                    </div>
                    {/* h3: items now sit under their category's h2. */}
                    <h3 className="font-semibold text-text">{item.name}</h3>
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-text-secondary">{item.description}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-lg font-bold text-primary-dark">{formatCurrency(item.price)}</span>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        aria-label={fmt(t.a11y.addItem, { name: item.name })}
                        aria-haspopup="dialog"
                        onClick={() => {
                          addLocked.current = false;
                          setSelectedItem(item);
                          setSelectedOptions([]);
                        }}
                        // active:scale-100 — a transform would make this button the
                        // containing block for its ::after mid-click, shrinking the
                        // card-wide hit area under the pointer and losing the click.
                        className="active:scale-100 after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                      >
                        <Plus size={14} aria-hidden="true" /> {t.menu.add}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal open={!!selectedItem} onClose={() => setSelectedItem(null)} title={selectedItem?.name || ''}>
        {selectedItem && (
          <div className="space-y-4">
            <div className="flex aspect-[4/3] max-h-[40vh] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-primary-light to-primary/10">
              {selectedItem.image_url ? (
                // alt="": the dialog title already names the product.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selectedItem.image_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-6xl" aria-hidden="true">🥐</span>
              )}
            </div>
            {selectedItem.description && <p className="text-sm text-text-secondary">{selectedItem.description}</p>}
            <p className="text-xl font-bold text-primary-dark">{formatCurrency(selectedItem.price)}</p>

            {getItemOptions(selectedItem.id).map((opt) => (
              <fieldset key={opt.id}>
                <legend className="mb-2 text-sm font-medium text-text">
                  {opt.name}
                  {opt.is_required ? (
                    <Badge status="PREPARING" className="ml-2">
                      {t.menu.required}
                    </Badge>
                  ) : null}
                </legend>
                <div className="space-y-1">
                  {getOptionValues(opt.id).map((val) => (
                    <label
                      key={val.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-border p-3 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={!!selectedOptions.find((o) => o.id === val.id)}
                          onChange={() => toggleOption(val)}
                          className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                        />
                        <span className="text-sm text-text">{val.name}</span>
                      </div>
                      {val.price_modifier > 0 && (
                        <span className="text-sm text-text-secondary">
                          <span className="sr-only">, </span>+{formatCurrency(val.price_modifier)}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            <Button type="button" variant="accent" className="w-full" size="lg" onClick={handleAddToCart}>
              {t.menu.addToCart} &middot;{' '}
              {formatCurrency(
                selectedItem.price + selectedOptions.reduce((s, o) => s + (o.price_modifier || 0), 0),
              )}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
