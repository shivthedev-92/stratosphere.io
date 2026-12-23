"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type TourStep = {
  /** Matches a data-tour attribute; without one the card is centered. */
  target?: string;
  title: string;
  body: string;
};

type Box = { top: number; left: number; width: number; height: number };

const GAP = 12;
const EDGE = 16;
const PAD = 6;

const findTarget = (name?: string) =>
  name ? document.querySelector<HTMLElement>(`[data-tour="${name}"]`) : null;

/** Right of the target if there is room, left of a tall one, below, above, else over its lower edge. */
function placeCard(box: Box | null, width: number, height: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clamp = (value: number, max: number) => Math.max(EDGE, Math.min(value, max - EDGE));
  if (!box) return { top: clamp((vh - height) / 2, vh - height), left: clamp((vw - width) / 2, vw - width) };
  const right = box.left + box.width + GAP;
  const below = box.top + box.height + GAP;
  const above = box.top - GAP - height;
  const left = clamp(box.left, vw - width);
  if (right + width + EDGE <= vw) return { top: clamp(box.top, vh - height), left: right };
  const before = box.left - GAP - width;
  if (before >= EDGE && box.height > vh / 2) return { top: clamp(box.top, vh - height), left: before };
  if (below + height + EDGE <= vh) return { top: below, left };
  if (above >= EDGE) return { top: above, left };
  return { top: vh - height - EDGE, left };
}

/** A short guided tour: dims the page, outlines one part at a time and explains it. */
export function Tour({
  steps,
  finishLabel = "Done",
  onFinish,
  onSkip,
}: {
  /** Define outside the component, so it keeps the same identity between renders. */
  steps: TourStep[];
  finishLabel?: string;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const [shown, setShown] = useState<TourStep[]>([]);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = shown[index];
  const isLast = index === shown.length - 1;

  const onSkipRef = useRef(onSkip);
  useEffect(() => {
    onSkipRef.current = onSkip;
  }, [onSkip]);

  // Steps for things that aren't on the page (an empty task list) are left out.
  // Checked after mount: the tour can render together with the page it points at.
  useLayoutEffect(() => {
    setShown(steps.filter((item) => !item.target || findTarget(item.target)));
  }, [steps]);

  useLayoutEffect(() => {
    if (!step) return;
    function measure() {
      const card = cardRef.current;
      if (!card) return;
      const rect = findTarget(step?.target)?.getBoundingClientRect();
      const next = rect
        ? { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
        : null;
      setBox(next);
      setPosition(placeCard(next, card.offsetWidth, card.offsetHeight));
    }
    findTarget(step?.target)?.scrollIntoView({ block: "center" });
    measure();
    // Capture, because the task list scrolls inside its own container.
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  // Same keyboard behavior as CrisisOverlay: focus moves in, Tab stays inside,
  // Escape closes, and focus goes back to where it was.
  const ready = shown.length > 0;
  useEffect(() => {
    if (!ready) return;
    const previous = document.activeElement as HTMLElement | null;
    const card = cardRef.current;
    card?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onSkipRef.current();
        return;
      }
      if (event.key !== "Tab" || !card) return;
      const buttons = Array.from(card.querySelectorAll<HTMLElement>("button"));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === card)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus?.({ preventScroll: true });
    };
  }, [ready]);

  if (!step) return null;

  return (
    <div className={`fixed inset-0 z-50 ${box ? "" : "bg-scrim"}`}>
      {box && (
        // The huge shadow dims everything except the outlined part.
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-card border-2 border-accent-soft"
          style={{ ...box, boxShadow: "0 0 0 9999px var(--scrim)" }}
        />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        tabIndex={-1}
        className="fixed w-[min(340px,calc(100vw-32px))] rounded-card border border-line bg-surface-solid p-5 text-fg shadow-2xl shadow-tint outline-none"
        style={position ?? { opacity: 0 }}
      >
        <div aria-live="polite">
          <p className="text-xs font-semibold text-fg-subtle">
            {index + 1} of {shown.length}
          </p>
          <h2 id="tour-title" className="mt-1 text-base font-bold">
            {step.title}
          </h2>
          <p id="tour-body" className="mt-2 text-sm leading-6 text-fg-muted">
            {step.body}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-control px-2 py-2 text-sm font-semibold text-fg-muted transition-colors hover:text-fg"
          >
            {isLast ? "Close" : "Skip tour"}
          </button>
          <div className="flex gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex(index - 1)}
                className="rounded-control border border-line-strong px-3 py-2 text-sm font-semibold transition-colors hover:border-fg-subtle"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onFinish() : setIndex(index + 1))}
              className="rounded-control bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              {isLast ? finishLabel : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
