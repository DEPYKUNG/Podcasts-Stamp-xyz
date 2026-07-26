"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Cover } from "../lib/types";

export type CoverFlowProps = {
  covers: Cover[];
  initialIndex?: number;
  onClose: () => void;
  onOpenDetails: (cover: Cover) => void;
};

type FlowStyle = CSSProperties & Record<`--${string}`, string | number>;

type DragSession = {
  pointerId: number;
  startX: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  dragged: boolean;
};

const VISIBLE_RADIUS = 2;
const DRAG_THRESHOLD = 7;
const FLICK_VELOCITY = 0.28; // px/ms

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function rubberBand(distance: number, dimension: number) {
  const constant = 0.55;
  return (distance * dimension * constant) /
    (dimension + constant * Math.abs(distance));
}

function safeInitialIndex(initialIndex: number | undefined, length: number) {
  if (!length) return 0;
  return clamp(Math.trunc(initialIndex ?? 0), 0, length - 1);
}

export default function CoverFlow({
  covers,
  initialIndex,
  onClose,
  onOpenDetails,
}: CoverFlowProps) {
  const [activeIndex, setActiveIndex] = useState(() =>
    safeInitialIndex(initialIndex, covers.length),
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isSettling, setIsSettling] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const suppressClickRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentIndex = clamp(activeIndex, 0, Math.max(0, covers.length - 1));
  const activeCover = covers[currentIndex];
  const visibleCovers = useMemo(
    () => covers
      .map((cover, index) => ({ cover, index }))
      .filter(({ index }) => Math.abs(index - currentIndex) <= VISIBLE_RADIUS),
    [covers, currentIndex],
  );

  const setDragPosition = useCallback((position: number) => {
    stageRef.current?.style.setProperty("--flow-drag-x", `${position}px`);
  }, []);

  const beginSettling = useCallback(() => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    setIsSettling(true);
    settleTimerRef.current = setTimeout(() => setIsSettling(false), 440);
  }, []);

  const moveTo = useCallback((nextIndex: number) => {
    if (!covers.length) return;
    const boundedIndex = clamp(nextIndex, 0, covers.length - 1);
    if (boundedIndex !== currentIndex) {
      setActiveIndex(boundedIndex);
      beginSettling();
    }
  }, [beginSettling, covers.length, currentIndex]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveTo(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveTo(currentIndex + 1);
    } else if (event.key === "Enter" && activeCover) {
      event.preventDefault();
      onOpenDetails(activeCover);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;

    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    setIsSettling(false);
    setIsDragging(true);
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      dragged: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const elapsed = event.timeStamp - drag.lastTime;
    if (elapsed > 0) {
      const instantaneousVelocity = (event.clientX - drag.lastX) / elapsed;
      drag.velocity = drag.velocity * 0.35 + instantaneousVelocity * 0.65;
    }
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;

    let distance = event.clientX - drag.startX;
    if ((currentIndex === 0 && distance > 0) ||
        (currentIndex === covers.length - 1 && distance < 0)) {
      distance = rubberBand(distance, Math.max(stageRef.current?.clientWidth ?? 1, 1));
    }
    if (Math.abs(distance) >= DRAG_THRESHOLD) drag.dragged = true;
    setDragPosition(distance);
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
    suppressClickRef.current = drag.dragged;

    if (!cancelled && covers.length > 1) {
      const distance = event.clientX - drag.startX;
      const stageWidth = Math.max(stageRef.current?.clientWidth ?? window.innerWidth, 1);
      const itemStep = clamp(stageWidth * 0.29, 132, 320);
      // A short momentum projection preserves release velocity without allowing
      // one flick to make the small collection unreadable.
      const projectedDistance = distance + drag.velocity * 110;
      let indexDelta = Math.round(-projectedDistance / itemStep);
      const passedDistance = Math.abs(distance) >= itemStep * 0.18;
      const passedVelocity = Math.abs(drag.velocity) >= FLICK_VELOCITY;

      if (indexDelta === 0 && (passedDistance || passedVelocity)) {
        indexDelta = drag.velocity !== 0
          ? -Math.sign(drag.velocity)
          : -Math.sign(distance);
      }
      indexDelta = clamp(indexDelta, -2, 2);
      moveTo(currentIndex + indexDelta);
    }

    beginSettling();
    requestAnimationFrame(() => setDragPosition(0));
    window.setTimeout(() => { suppressClickRef.current = false; }, 0);
  };

  if (!activeCover) {
    return (
      <div
        ref={dialogRef}
        className="cover-flow cover-flow--empty"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cover-flow-title"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          }
        }}
      >
        <div className="cover-flow__empty-state">
          <p className="eyebrow">COVER FLOW · 封面流</p>
          <h2 id="cover-flow-title">暂无可浏览的封面</h2>
          <button type="button" onClick={onClose}>返回集邮册</button>
        </div>
      </div>
    );
  }

  const stageStyle: FlowStyle = {
    "--flow-drag-x": "0px",
    "--flow-active-index": currentIndex,
    "--flow-accent": activeCover.accent,
  };

  return (
    <div
      ref={dialogRef}
      className={`cover-flow${isDragging ? " is-dragging" : ""}${isSettling ? " is-settling" : ""}`}
      style={{ "--flow-accent": activeCover.accent } as FlowStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cover-flow-title"
      aria-describedby="cover-flow-instructions"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      <div className="cover-flow__backdrop" aria-hidden="true" />

      <header className="cover-flow__topbar">
        <div>
          <p className="eyebrow">COVER FLOW · 封面流</p>
          <h2 id="cover-flow-title">连续翻阅全册</h2>
        </div>
        <p className="cover-flow__progress">
          <b>{String(currentIndex + 1).padStart(2, "0")}</b>
          <span>/ {String(covers.length).padStart(2, "0")}</span>
        </p>
        <button
          className="cover-flow__close"
          type="button"
          onClick={onClose}
          aria-label="退出封面流"
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>

      <div
        ref={stageRef}
        className="cover-flow__stage"
        style={stageStyle}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => finishDrag(event)}
        onPointerCancel={(event) => finishDrag(event, true)}
        role="group"
        aria-label="节目封面浏览器"
      >
        <div className="cover-flow__track">
          {visibleCovers.map(({ cover, index }) => {
            const offset = index - currentIndex;
            const distance = Math.abs(offset);
            const isCurrent = offset === 0;
            const cardStyle: FlowStyle = {
              "--flow-offset": offset,
              "--flow-distance": distance,
              "--flow-direction": Math.sign(offset),
              "--cover-accent": cover.accent,
              zIndex: VISIBLE_RADIUS + 1 - distance,
            };

            return (
              <button
                className={`cover-flow__card${isCurrent ? " is-current" : " is-side"}`}
                style={cardStyle}
                type="button"
                key={cover.id}
                aria-current={isCurrent ? "true" : undefined}
                aria-label={isCurrent
                  ? `查看 ${cover.title} 的详情`
                  : `切换到 ${cover.title}`}
                tabIndex={isCurrent ? 0 : -1}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  if (isCurrent) onOpenDetails(cover);
                  else moveTo(index);
                }}
              >
                <span className="cover-flow__artwork">
                  <span className="stamp-perforation large">
                    <img
                      src={cover.image}
                      alt={`${cover.title}完整节目封面`}
                      draggable={false}
                      loading={isCurrent ? "eager" : "lazy"}
                      onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
                    />
                  </span>
                  <span className="cover-flow__reflection" aria-hidden="true">
                    <img src={cover.image} alt="" draggable={false} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="cover-flow__meta">
        <p className="eyebrow">{activeCover.issue}</p>
        <h3>{activeCover.title}</h3>
        <p>{activeCover.author}</p>
      </div>
      <p className="cover-flow__hint" id="cover-flow-instructions">
        <span aria-hidden="true">←</span> 滑动或使用方向键浏览 · 点击中央封面查看详情 <span aria-hidden="true">→</span>
      </p>
      <p className="cover-flow__announcement" role="status" aria-live="polite" aria-atomic="true">
        第 {currentIndex + 1} 枚，共 {covers.length} 枚，{activeCover.title}，{activeCover.author}
      </p>
    </div>
  );
}
