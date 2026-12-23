"use client";

import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useMotionValue } from "framer-motion";
import { Copy, Minus, Square, X } from "@/components/pixel-icons";
import { cn } from "@/lib/utils";

export type WindowMode = "normal" | "max" | "left" | "right";
type SnapMode = Exclude<WindowMode, "normal">;

export interface WindowLabels {
  close: string;
  minimize: string;
  maximize: string;
  restore: string;
}

interface OsWindowProps {
  title: string;
  labels: WindowLabels;
  onClose: () => void;
  onMinimize: () => void;
  onFocus: () => void;
  zIndex: number;
  offset: { x: number; y: number };
  constraintsRef: RefObject<HTMLElement | null>;
  className?: string;
  /** Focused window: striped title bar, like a classic 1-bit desktop. */
  active?: boolean;
  bodyClassName?: string;
  compact?: boolean;
  closing?: boolean;
  minimized?: boolean;
  /** Matches the `data-task-id` of this window's taskbar button. */
  taskId?: string;
  onClosed: () => void;
  children: ReactNode;
}

const SNAP_EDGE = 12;
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_IN = "cubic-bezier(0.55, 0, 0.75, 0.2)";

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DETACH_DISTANCE = 6;

const snapClasses: Record<SnapMode, string> = {
  max: "absolute inset-2 w-auto",
  left: "absolute inset-y-2 left-2 w-[calc(50%-0.75rem)]",
  right: "absolute inset-y-2 right-2 w-[calc(50%-0.75rem)]",
};

interface DragState {
  pointerX: number;
  pointerY: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  pending: boolean;
}

function clamp(value: number, a: number, b: number) {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return Math.min(Math.max(value, lo), hi);
}

function DeferredContent({ children }: { children: ReactNode }) {
  const ready = useDeferredValue(true, false);
  return ready ? children : null;
}

const controlButton =
  "flex shrink-0 items-center justify-center border-2 bg-background text-foreground hover:bg-foreground hover:text-background active:translate-y-px";

export function OsWindow({
  title,
  labels,
  onClose,
  onMinimize,
  onFocus,
  zIndex,
  offset,
  constraintsRef,
  className,
  active = true,
  bodyClassName,
  compact = false,
  closing = false,
  minimized = false,
  taskId,
  onClosed,
  children,
}: OsWindowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(offset.x);
  const y = useMotionValue(offset.y);
  const drag = useRef<DragState | null>(null);
  const restoreSize = useRef<{ w: number; h: number } | null>(null);
  const [mode, setMode] = useState<WindowMode>("normal");
  const [preview, setPreview] = useState<SnapMode | null>(null);

  const snapped = !compact && mode !== "normal";


  const flipFrom = useRef<DOMRect | null>(null);
  const geometryAnim = useRef<Animation | null>(null);
  const minimizeAnim = useRef<Animation | null>(null);
  const wasMinimized = useRef(minimized);

  useLayoutEffect(() => {
    const el = ref.current;
    const first = flipFrom.current;
    flipFrom.current = null;
    if (!el || !first || reducedMotion()) return;
    const last = el.getBoundingClientRect();
    if (!last.width || !last.height) return;
    const sx = first.width / last.width;
    const sy = first.height / last.height;
    // The drag offset lives in `transform`, which is applied after `scale`,
    // so it has to be compensated for while the window is scaled.
    const ox = snapped ? 0 : x.get();
    const oy = snapped ? 0 : y.get();
    const tx = first.left - last.left + (1 - sx) * ox;
    const ty = first.top - last.top + (1 - sy) * oy;
    geometryAnim.current?.cancel();
    geometryAnim.current = el.animate(
      [
        { transformOrigin: "0 0", translate: `${tx}px ${ty}px`, scale: `${sx} ${sy}` },
        { transformOrigin: "0 0", translate: "0 0", scale: "1 1" },
      ],
      { duration: 320, easing: EASE_OUT },
    );
  }, [mode, snapped, x, y]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || wasMinimized.current === minimized) return;
    wasMinimized.current = minimized;

    minimizeAnim.current?.cancel();
    if (!minimized) el.style.visibility = "";
    if (reducedMotion()) {
      if (minimized) el.style.visibility = "hidden";
      return;
    }

    const rect = el.getBoundingClientRect();
    const task = taskId
      ? document.querySelector<HTMLElement>(`[data-task-id="${taskId}"]`)
      : null;
    const target = task?.getBoundingClientRect();
    const dx = target?.width
      ? target.left + target.width / 2 - (rect.left + rect.width / 2)
      : 0;
    const dy = target?.width
      ? target.top + target.height / 2 - (rect.top + rect.height / 2)
      : window.innerHeight - rect.top;
    const shown = { translate: "0 0", scale: "1", opacity: 1 };
    const docked = { translate: `${dx}px ${dy}px`, scale: "0.08", opacity: 0 };

    const anim = el.animate(minimized ? [shown, docked] : [docked, shown], {
      duration: minimized ? 280 : 360,
      easing: minimized ? EASE_IN : EASE_OUT,
      fill: minimized ? "forwards" : "none",
    });
    minimizeAnim.current = anim;
    if (minimized) {
      anim.onfinish = () => {
        el.style.visibility = "hidden";
      };
    }
  }, [minimized, taskId]);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) {
      el.focus({ preventScroll: true });
    }
  }, []);

  const areaRect = () =>
    constraintsRef.current?.getBoundingClientRect() ??
    new DOMRect(0, 0, window.innerWidth, window.innerHeight);

  const boundsFor = (
    area: DOMRect,
    baseLeft: number,
    baseTop: number,
    w: number,
    h: number,
  ) => ({
    minX: area.left - baseLeft,
    maxX: area.right - baseLeft - w,
    minY: area.top - baseTop,
    maxY: area.bottom - baseTop - h,
  });

  const snapTo = (next: WindowMode) => {
    if (next === mode || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (mode === "normal") {
      restoreSize.current = { w: rect.width, h: rect.height };
    }
    flipFrom.current = rect;
    setMode(next);
  };

  const toggleMax = () => snapTo(mode === "normal" ? "max" : "normal");

  const onBarPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (compact || closing || e.button !== 0 || !ref.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = ref.current.getBoundingClientRect();
    const area = areaRect();
    const baseLeft = rect.left - x.get();
    const baseTop = rect.top - y.get();
    drag.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: x.get(),
      startY: y.get(),
      originX: x.get(),
      originY: y.get(),
      bounds: boundsFor(area, baseLeft, baseTop, rect.width, rect.height),
      pending: mode !== "normal",
    };
  };

  const detach = (d: DragState, clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const area = areaRect();
    const w = Math.min(restoreSize.current?.w ?? 640, area.width - 16);
    const h = Math.min(restoreSize.current?.h ?? 480, area.height - 16);
    const ratio = (clientX - rect.left) / rect.width;
    const baseLeft = area.left + (area.width - w) / 2;
    const baseTop = area.top + (area.height - h) / 2;
    const bounds = boundsFor(area, baseLeft, baseTop, w, h);
    const nx = clamp(clientX - ratio * w - baseLeft, bounds.minX, bounds.maxX);
    const ny = clamp(rect.top - baseTop, bounds.minY, bounds.maxY);
    x.set(nx);
    y.set(ny);
    drag.current = {
      ...d,
      pointerX: clientX,
      pointerY: clientY,
      startX: nx,
      startY: ny,
      originX: nx,
      originY: ny,
      bounds,
      pending: false,
    };
    setMode("normal");
  };

  const onBarPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.pointerX;
    const dy = e.clientY - d.pointerY;
    if (d.pending) {
      if (Math.hypot(dx, dy) >= DETACH_DISTANCE) {
        detach(d, e.clientX, e.clientY);
      }
      return;
    }
    x.set(clamp(d.startX + dx, d.bounds.minX, d.bounds.maxX));
    y.set(clamp(d.startY + dy, d.bounds.minY, d.bounds.maxY));

    const area = areaRect();
    setPreview(
      e.clientX <= area.left + SNAP_EDGE
        ? "left"
        : e.clientX >= area.right - SNAP_EDGE
          ? "right"
          : e.clientY <= area.top + SNAP_EDGE / 2
            ? "max"
            : null,
    );
  };

  const onBarPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.pending && preview) {

      snapTo(preview);
      x.set(d.originX);
      y.set(d.originY);
    }
    setPreview(null);
  };

  const animation = closing
    ? cn("pointer-events-none", compact ? "animate-sheet-out" : "animate-window-out")
    : minimized
      ? "pointer-events-none"
      : compact
        ? "animate-sheet-in"
        : "animate-window-in";

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center p-2"
      style={{ zIndex }}
    >
      {preview && (
        <div
          aria-hidden
          className={cn(
            "animate-in fade-in zoom-in-95 dither-25 absolute border-2 border-dashed transition-all duration-200 ease-out",
            snapClasses[preview],
          )}
        />
      )}
      <motion.div
        ref={ref}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        inert={minimized}
        data-snapped={snapped ? mode : undefined}
        style={{ x, y }}
        onPointerDown={closing ? undefined : onFocus}
        onAnimationEnd={(e) => {
          if (closing && e.target === e.currentTarget) onClosed();
        }}
        className={cn(
          "group/window pointer-events-auto flex max-h-full flex-col overflow-hidden border-2 bg-background shadow-retro-lg outline-none sm:max-h-[calc(100%-3rem)]",
          className,
          compact && "size-full transform-none! sm:max-h-full",
          snapped &&
            cn(snapClasses[mode as SnapMode], "max-h-none transform-none! sm:max-h-none"),
          animation,
        )}
      >
        <div
          onPointerDown={onBarPointerDown}
          onPointerMove={onBarPointerMove}
          onPointerUp={onBarPointerEnd}
          onPointerCancel={onBarPointerEnd}
          onDoubleClick={compact ? undefined : toggleMax}
          className={cn(
            "flex shrink-0 items-center border-b-2 bg-background px-2 text-foreground select-none",
            active && "title-stripes",
            compact
              ? "h-12"
              : "h-9 cursor-grab touch-none active:cursor-grabbing",
          )}
        >
          <span
            className={cn(
              "min-w-0 truncate bg-background px-2 font-pixel text-sm font-semibold sm:text-base",
              !active && "text-muted-foreground",
            )}
          >
            {title}
          </span>
          <span className="min-w-3 flex-1" />
          <div
            className="flex shrink-0 items-center gap-1.5 bg-background pl-2"
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            {!compact && (
              <>
                <button
                  type="button"
                  aria-label={labels.minimize}
                  title={labels.minimize}
                  onClick={onMinimize}
                  className={cn(controlButton, "size-6")}
                >
                  <Minus className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={snapped ? labels.restore : labels.maximize}
                  title={snapped ? labels.restore : labels.maximize}
                  onClick={toggleMax}
                  className={cn(controlButton, "size-6")}
                >
                  {snapped ? (
                    <Copy className="size-4" aria-hidden />
                  ) : (
                    <Square className="size-4" aria-hidden />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              aria-label={labels.close}
              title={labels.close}
              onClick={onClose}
              className={cn(controlButton, compact ? "size-9" : "size-6")}
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>
        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7",
            bodyClassName,
          )}
        >
          <DeferredContent>{children}</DeferredContent>
        </div>
      </motion.div>
    </div>
  );
}
