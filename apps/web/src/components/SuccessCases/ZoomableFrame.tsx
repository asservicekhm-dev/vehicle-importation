'use client';

import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useReducedMotion } from 'motion/react';
import clsx from 'clsx';

import styles from './CaseLightbox.module.scss';

type Props = {
  children: ReactNode;
  /** Reset zoom when the active slide changes. */
  resetKey: string | number;
  onZoomChange?: (zoomed: boolean) => void;
  className?: string;
  ariaLabel?: string;
};

type Point = { x: number; y: number };

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const TOGGLE_SCALE = 2.5;
const WHEEL_STEP = 0.0018;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function clampPan(tx: number, ty: number, scale: number, width: number, height: number) {
  if (scale <= 1 || width <= 0 || height <= 0) return { x: 0, y: 0 };
  const maxX = ((scale - 1) * width) / 2;
  const maxY = ((scale - 1) * height) / 2;
  return {
    x: clamp(tx, -maxX, maxX),
    y: clamp(ty, -maxY, maxY),
  };
}

/**
 * Double-click / wheel / pinch zoom toward a point, with pan when zoomed.
 * Parents should lock Swiper swipe while `onZoomChange(true)`.
 */
export function ZoomableFrame({
  children,
  resetKey,
  onZoomChange,
  className,
  ariaLabel,
}: Props) {
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const scaleRef = useRef(scale);
  const offsetRef = useRef(offset);
  const pointersRef = useRef<Map<number, Point>>(new Map());
  const pinchRef = useRef<{ distance: number; scale: number } | null>(null);
  const dragRef = useRef<{ pointerId: number; start: Point; origin: Point } | null>(null);

  scaleRef.current = scale;
  offsetRef.current = offset;

  const publish = useCallback(
    (nextScale: number, nextOffset: Point) => {
      const el = rootRef.current;
      const rect = el?.getBoundingClientRect();
      const width = rect?.width ?? 0;
      const height = rect?.height ?? 0;
      const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
      const pan =
        clampedScale <= 1
          ? { x: 0, y: 0 }
          : clampPan(nextOffset.x, nextOffset.y, clampedScale, width, height);
      scaleRef.current = clampedScale;
      offsetRef.current = pan;
      setScale(clampedScale);
      setOffset(pan);
      onZoomChange?.(clampedScale > 1.01);
    },
    [onZoomChange],
  );

  useEffect(() => {
    publish(1, { x: 0, y: 0 });
    setDragging(false);
    pointersRef.current.clear();
    pinchRef.current = null;
    dragRef.current = null;
  }, [resetKey, publish]);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, nextScale: number) => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const prev = scaleRef.current;
      const clamped = clamp(nextScale, MIN_SCALE, MAX_SCALE);
      if (clamped === prev) return;

      // Keep the point under the cursor fixed while scaling.
      const cx = clientX - rect.left - rect.width / 2;
      const cy = clientY - rect.top - rect.height / 2;
      const ox = offsetRef.current.x;
      const oy = offsetRef.current.y;
      const ratio = clamped / prev;
      publish(clamped, {
        x: cx - (cx - ox) * ratio,
        y: cy - (cy - oy) * ratio,
      });
    },
    [publish],
  );

  const onDoubleClick = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      event.preventDefault();
      const next = scaleRef.current > 1.05 ? 1 : TOGGLE_SCALE;
      zoomAt(event.clientX, event.clientY, next);
    },
    [zoomAt],
  );

  // Native wheel listener — React's onWheel is often passive and cannot preventDefault.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = -event.deltaY;
      const factor = Math.exp(delta * WHEEL_STEP);
      zoomAt(event.clientX, event.clientY, scaleRef.current * factor);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (!el) return;
    el.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      pinchRef.current = {
        distance: Math.hypot(dx, dy) || 1,
        scale: scaleRef.current,
      };
      dragRef.current = null;
      setDragging(false);
      return;
    }

    if (scaleRef.current > 1.01) {
      dragRef.current = {
        pointerId: event.pointerId,
        start: { x: event.clientX, y: event.clientY },
        origin: { ...offsetRef.current },
      };
      setDragging(true);
    }
  }, []);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(event.pointerId)) return;
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointersRef.current.size >= 2 && pinchRef.current) {
        const pts = [...pointersRef.current.values()];
        const dx = pts[0].x - pts[1].x;
        const dy = pts[0].y - pts[1].y;
        const distance = Math.hypot(dx, dy) || 1;
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const nextScale = pinchRef.current.scale * (distance / pinchRef.current.distance);
        zoomAt(midX, midY, nextScale);
        return;
      }

      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      publish(scaleRef.current, {
        x: drag.origin.x + (event.clientX - drag.start.x),
        y: drag.origin.y + (event.clientY - drag.start.y),
      });
    },
    [publish, zoomAt],
  );

  const endPointer = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (el?.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }
    pointersRef.current.delete(event.pointerId);
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      setDragging(false);
    }
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (pointersRef.current.size === 1 && scaleRef.current > 1.01) {
      const [id, point] = [...pointersRef.current.entries()][0]!;
      dragRef.current = {
        pointerId: id,
        start: point,
        origin: { ...offsetRef.current },
      };
      setDragging(true);
    }
  }, []);

  const zoomed = scale > 1.01;

  return (
    <div
      ref={rootRef}
      className={clsx(
        styles.zoomFrame,
        zoomed && styles.zoomFrameZoomed,
        dragging && styles.zoomFrameDragging,
        className,
      )}
      style={{
        // Instant jumps when reduced motion; otherwise CSS transition on transform.
        transition: reduceMotion || dragging ? 'none' : undefined,
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
      }}
      onDoubleClick={onDoubleClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      role='img'
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}
