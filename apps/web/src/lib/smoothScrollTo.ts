import { getLenisInstance } from '@/components/SmoothScroll';

/** Fired before scrolling to a hash so LazyMount can start the chunk early. */
export const HASH_SCROLL_TARGET_EVENT = 'autosearch:hash-scroll-target';

/**
 * Fired with a document Y-range so LazyMounts we will scroll past can start
 * before the ease — keeps layout stable for one smooth destination.
 */
export const HASH_SCROLL_RANGE_EVENT = 'autosearch:hash-scroll-range';

/** Prefer scrolling after LazyMount swaps along the path so the ease has one destination. */
const PATH_WAIT_MS = 1400;
const ALIGN_SLACK_PX = 24;
/** Retarget mid-flight when LazyMount growth above the destination drifts the aim. */
const RETARGET_DRIFT_PX = 48;
/** Same-direction corrections after the first ease if layout is still settling. */
const MAX_CATCH_UPS = 3;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function emitHashScrollTarget(id: string): void {
  window.dispatchEvent(
    new CustomEvent(HASH_SCROLL_TARGET_EVENT, {
      detail: { id },
    }),
  );
}

function emitHashScrollRange(fromY: number, toY: number): void {
  const top = Math.min(fromY, toY) - 240;
  const bottom = Math.max(fromY, toY) + 240;
  window.dispatchEvent(
    new CustomEvent(HASH_SCROLL_RANGE_EVENT, {
      detail: { top, bottom },
    }),
  );
}

type SmoothScrollOptions = {
  /** When false, only scrolls — caller already updated the URL. Default true. */
  updateUrl?: boolean;
  /**
   * Delay before scrolling. Use after `history.pushState`: Next.js patches history
   * and can reset scroll in the same turn, which is why the first CTA click only
   * updated the URL.
   */
  deferMs?: number;
  /** Default is smooth, or `auto` when the user prefers reduced motion. */
  behavior?: ScrollBehavior;
};

function scrollMarginTop(el: Element): number {
  return parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
}

function targetScrollTop(el: Element): number {
  return el.getBoundingClientRect().top + window.scrollY - scrollMarginTop(el);
}

function hasPendingShell(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  // Id may sit on the shell itself (BookingForm) or on a LazyMount wrapper
  // that still contains a shell child (SuccessCases).
  if (el.matches('[data-ac-shell], [aria-busy="true"]')) return true;
  return Boolean(el.querySelector('[data-ac-shell], [aria-busy="true"]'));
}

type FollowSession = { id: string; cancel: () => void };

let activeFollow: FollowSession | null = null;

function cancelActiveFollow(): void {
  activeFollow?.cancel();
  activeFollow = null;
}

/**
 * Prefetch from document top through the farther scroll point. Shells *above*
 * the destination also expand via IO rootMargin as we approach — if they are
 * still shells when we ease, they push the target down mid-flight (undershoot).
 */
function pathBottomY(fromY: number, toY: number): number {
  return Math.max(fromY, toY) + 240;
}

function shellsBlockingPath(toY: number): boolean {
  const bottom = pathBottomY(window.scrollY, toY);
  return [...document.querySelectorAll('[data-ac-shell]')].some((shell) => {
    const y = shell.getBoundingClientRect().top + window.scrollY;
    return y <= bottom;
  });
}

function warmPath(id: string): number {
  const el = document.getElementById(id);
  const toY = el ? targetScrollTop(el) : window.scrollY;
  // From 0 so everything above the destination mounts before we ease.
  emitHashScrollRange(0, pathBottomY(window.scrollY, toY));
  return toY;
}

/**
 * Keep `pinId` visually fixed while LazyMounts above expand. Without this,
 * path warm-up grows content above the fold and scrollY jumps down — then the
 * ease to the real target reverses upward (the "stagger").
 */
function pinHashInView(pinId: string | null): () => void {
  if (!pinId) return () => {};

  const sync = () => {
    const el = document.getElementById(pinId);
    if (!el) return;
    const drift = el.getBoundingClientRect().top - scrollMarginTop(el);
    if (Math.abs(drift) < 0.5) return;
    const lenis = getLenisInstance();
    if (lenis) {
      lenis.scrollTo(lenis.animatedScroll + drift, { immediate: true });
    } else {
      window.scrollBy(0, drift);
    }
  };

  const ro = new ResizeObserver(sync);
  ro.observe(document.documentElement);
  sync();
  return () => ro.disconnect();
}

/** Wait for destination + path LazyMount shells to swap (or the wait cap). */
function whenPathReady(id: string, maxWaitMs: number, pinId: string | null): Promise<void> {
  const unpin = pinHashInView(pinId);
  warmPath(id);

  return new Promise((resolve) => {
    const started = performance.now();

    const tick = () => {
      const el = document.getElementById(id);
      if (!el) {
        unpin();
        resolve();
        return;
      }
      const toY = warmPath(id);

      const ready = !hasPendingShell(id) && !shellsBlockingPath(toY);
      if (ready || performance.now() - started >= maxWaitMs) {
        unpin();
        resolve();
        return;
      }
      window.setTimeout(tick, 40);
    };

    tick();
  });
}

function isAligned(id: string, slack = ALIGN_SLACK_PX): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  return Math.abs(el.getBoundingClientRect().top - scrollMarginTop(el)) <= slack;
}

/**
 * One continuous Lenis ease to a hash target. Prefetches LazyMounts along the
 * path and waits briefly for the destination shell → real swap, then eases once.
 */
function scrollToIdFollowing(id: string, behavior: ScrollBehavior): boolean {
  const target = document.getElementById(id);
  if (!target) return false;

  // Capture before the caller updates the URL to the destination hash.
  const leavingHash = window.location.hash.replace(/^#/, '') || null;
  const pinLeaving = leavingHash && leavingHash !== id ? leavingHash : null;

  cancelActiveFollow();

  const immediate = behavior === 'auto' || prefersReducedMotion();
  let cancelled = false;
  let catchUpsLeft = immediate ? 0 : MAX_CATCH_UPS;

  const listeners: Array<() => void> = [];

  const cleanup = () => {
    if (cancelled) return;
    cancelled = true;
    listeners.forEach((off) => off());
    if (activeFollow?.id === id) activeFollow = null;
  };

  const stopOnUser = () => cleanup();
  window.addEventListener('wheel', stopOnUser, { passive: true });
  window.addEventListener('touchmove', stopOnUser, { passive: true });
  listeners.push(() => {
    window.removeEventListener('wheel', stopOnUser);
    window.removeEventListener('touchmove', stopOnUser);
  });

  const onHashChange = () => {
    if (window.location.hash.replace(/^#/, '') !== id) cleanup();
  };
  window.addEventListener('hashchange', onHashChange);
  listeners.push(() => window.removeEventListener('hashchange', onHashChange));

  let lastDest = targetScrollTop(target);
  let inFlight = false;

  const pathUnsettled = () => {
    const el = document.getElementById(id);
    if (!el) return false;
    return !isAligned(id) || shellsBlockingPath(targetScrollTop(el));
  };

  const finishOrCatchUp = () => {
    if (cancelled) return;
    inFlight = false;

    // Stay in follow mode while LazyMounts above the destination still expand —
    // ending on the first onComplete is what caused the land→bounce stagger.
    if (pathUnsettled() && catchUpsLeft > 0) {
      catchUpsLeft -= 1;
      const shellsLeft = (() => {
        const el = document.getElementById(id);
        return el ? shellsBlockingPath(targetScrollTop(el)) : false;
      })();
      window.setTimeout(
        () => {
          if (cancelled) return;
          go(false);
        },
        shellsLeft ? 64 : 0,
      );
      return;
    }

    if (!isAligned(id)) {
      go(true);
      return;
    }

    cleanup();
  };

  const go = (nextImmediate: boolean) => {
    if (cancelled) return;
    const el = document.getElementById(id);
    if (!el) {
      cleanup();
      return;
    }

    // Recalculate after prefetch/layout so the ease has the final destination.
    const top = targetScrollTop(el);
    lastDest = top;
    const lenis = getLenisInstance();
    inFlight = true;

    if (lenis) {
      const remaining = Math.abs(top - lenis.animatedScroll);
      lenis.scrollTo(top, {
        immediate: nextImmediate,
        // Catch-ups stay short so they read as one continuous ease, not a second trip.
        ...(nextImmediate || catchUpsLeft === MAX_CATCH_UPS
          ? {}
          : { duration: Math.min(0.85, Math.max(0.28, remaining / 2800)) }),
        onComplete: finishOrCatchUp,
      });
      return;
    }

    el.scrollIntoView({
      behavior: nextImmediate ? 'auto' : 'smooth',
      block: 'start',
    });
    window.setTimeout(finishOrCatchUp, nextImmediate ? 0 : 450);
  };

  // If a shell above the destination still expands mid-ease, retarget without
  // reversing — Lenis continues from the current scroll toward the new top.
  const retarget = () => {
    if (cancelled || !inFlight) return;
    const el = document.getElementById(id);
    if (!el) return;
    const top = targetScrollTop(el);
    if (Math.abs(top - lastDest) < RETARGET_DRIFT_PX) return;
    lastDest = top;
    const lenis = getLenisInstance();
    if (!lenis) return;
    const remaining = Math.abs(top - lenis.animatedScroll);
    lenis.scrollTo(top, {
      // Shorter ease so a mid-flight correction feels continuous, not a second trip.
      duration: Math.min(1.1, Math.max(0.35, remaining / 2500)),
      onComplete: finishOrCatchUp,
    });
  };

  const ro = new ResizeObserver(retarget);
  ro.observe(document.documentElement);
  listeners.push(() => ro.disconnect());

  const safety = window.setTimeout(cleanup, 6000);
  listeners.push(() => window.clearTimeout(safety));

  activeFollow = { id, cancel: cleanup };

  if (immediate) {
    warmPath(id);
    go(true);
    return true;
  }

  void whenPathReady(id, PATH_WAIT_MS, pinLeaving).then(() => {
    if (cancelled) return;
    requestAnimationFrame(() => {
      if (cancelled) return;
      go(false);
    });
  });

  return true;
}

function syncHashUrl(id: string): void {
  // Keep pathname + search — a bare `#hash` pushState can drop `?service=`.
  const nextUrl = `${window.location.pathname}${window.location.search}#${id}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (currentUrl !== nextUrl) {
    window.history.pushState(null, '', nextUrl);
  }
}

/** Smooth-scroll to page top (Lenis when active). Optionally clears `#hash`. */
export function smoothScrollToTop(options: { clearHash?: boolean } = {}): void {
  if (typeof window === 'undefined') return;

  cancelActiveFollow();

  if (options.clearHash && window.location.hash) {
    const nextUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', nextUrl);
  }

  const immediate = prefersReducedMotion();
  const lenis = getLenisInstance();
  if (lenis) {
    lenis.scrollTo(0, { immediate });
    return;
  }

  window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
}

/** Smooth-scroll to a same-page hash target, respecting scroll-margin and reduced motion. */
export function smoothScrollToHash(hash: string, options: SmoothScrollOptions = {}): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const id = hash.replace(/^#/, '').trim();
  if (!id) return false;

  const behavior: ScrollBehavior =
    options.behavior ?? (prefersReducedMotion() ? 'auto' : 'smooth');

  const run = () => {
    // Notify before scroll — LazyMount can start the chunk while we wait/ease.
    emitHashScrollTarget(id);
    const found = scrollToIdFollowing(id, behavior);
    if (found && options.updateUrl !== false) {
      syncHashUrl(id);
    }
    return found;
  };

  const deferMs = options.deferMs ?? 0;
  if (deferMs > 0) {
    window.setTimeout(() => {
      run();
    }, deferMs);
    // Optimistic: element is expected to exist; caller still proceeds.
    return Boolean(document.getElementById(id));
  }

  return run();
}
