'use client';

import { type ComponentType, type ReactNode, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { HASH_SCROLL_RANGE_EVENT, HASH_SCROLL_TARGET_EVENT } from '@/lib/smoothScrollTo';

type Props<P extends object> = {
  load: () => Promise<ComponentType<P>>;
  props: P;
  shell: ReactNode;
  /** How early to start the import before the shell enters the viewport. */
  rootMargin?: string;
  /**
   * Start the import immediately (skip IntersectionObserver). Prefer letting
   * `id` auto-match `location.hash` — pass `eager` only for non-hash cases.
   */
  eager?: boolean;
  /** Stable hash target that survives shell → real swap. */
  id?: string;
  className?: string;
};

function hashMatches(id?: string): boolean {
  if (!id || typeof window === 'undefined') return false;
  return window.location.hash.replace(/^#/, '') === id;
}

/**
 * Loads a client component with a raw `import()` once the shell nears the
 * viewport. Unlike `next/dynamic`, this does not emit a head preload, so
 * below-fold libraries stay out of the LCP window.
 */
export function LazyMount<P extends object>({
  load,
  props,
  shell,
  rootMargin = '400px 0px',
  eager = false,
  id,
  className,
}: Props<P>) {
  const [Component, setComponent] = useState<ComponentType<P> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (Component || startedRef.current) return undefined;

    const node = rootRef.current;
    if (!node) return undefined;

    let io: IntersectionObserver | null = null;

    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      io?.disconnect();
      void load()
        .then((mod) => setComponent(() => mod))
        .catch(() => {
          // Allow a later IO / retry path to try again after a failed chunk.
          startedRef.current = false;
        });
    };

    // Hash deep-links: start immediately so HashScroll does not land on an
    // opacity-0 shell while IntersectionObserver waits a frame.
    if (eager || hashMatches(id) || typeof IntersectionObserver === 'undefined') {
      start();
      return undefined;
    }

    const onHashIntent = (event?: Event) => {
      if (hashMatches(id)) {
        start();
        return;
      }
      if (!event) return;
      const detail = (event as CustomEvent<{ id?: string }>).detail;
      if (id && detail?.id === id) start();
    };

    const onScrollRange = (event: Event) => {
      const detail = (event as CustomEvent<{ top?: number; bottom?: number }>).detail;
      if (detail?.top == null || detail?.bottom == null) return;
      const y = node.getBoundingClientRect().top + window.scrollY;
      if (y >= detail.top && y <= detail.bottom) start();
    };

    // Same-page `/#prices` → `#cases` uses pushState (no hashchange). The
    // scroll helper emits target + range events before Lenis moves.
    window.addEventListener('hashchange', onHashIntent);
    window.addEventListener('popstate', onHashIntent);
    window.addEventListener(HASH_SCROLL_TARGET_EVENT, onHashIntent);
    window.addEventListener(HASH_SCROLL_RANGE_EVENT, onScrollRange);

    io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          start();
        }
      },
      { rootMargin, threshold: 0 },
    );
    io.observe(node);

    // IO callbacks are async — kick immediately when already on-screen.
    const records = io.takeRecords();
    if (records.some((entry) => entry.isIntersecting)) {
      start();
    } else {
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 0;
      const margin = 400;
      if (rect.bottom > -margin && rect.top < vh + margin) {
        start();
      }
    }

    return () => {
      io?.disconnect();
      window.removeEventListener('hashchange', onHashIntent);
      window.removeEventListener('popstate', onHashIntent);
      window.removeEventListener(HASH_SCROLL_TARGET_EVENT, onHashIntent);
      window.removeEventListener(HASH_SCROLL_RANGE_EVENT, onScrollRange);
    };
  }, [Component, load, rootMargin, eager, id]);

  return (
    <div ref={rootRef} id={id} className={clsx(className)}>
      {Component ? <Component {...props} /> : shell}
    </div>
  );
}
