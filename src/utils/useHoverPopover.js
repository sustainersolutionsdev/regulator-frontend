import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useHoverPopover - the regulation pop-up's open/close rules, shared by the
 * Roadmap and the Dashboard (they had the same code inline until v0.14.0).
 *
 *  - Hover opens a preview, but only after the pointer has rested on the
 *    regulation for HOVER_OPEN_DELAY_MS (v0.14.0, task 7; Nov 29 P4), so
 *    passing over the list no longer flashes pop-ups. Leaving before then
 *    cancels it. Moving onto an open pop-up keeps it open at once.
 *  - Leaving the regulation and the pop-up closes a preview after
 *    CLOSE_DELAY_MS, so the pointer can travel between them.
 *  - Click (and Enter / Space, which click) opens at once and pins it;
 *    clicking the same regulation again closes it.
 *
 * open is { id, anchor (the element that opened it), pinned } or null.
 */
export const HOVER_OPEN_DELAY_MS = 400;
export const CLOSE_DELAY_MS = 200;

export function useHoverPopover() {
  const [open, setOpen] = useState(null);
  const openTimer = useRef(null);
  const closeTimer = useRef(null);

  const cancelTimers = useCallback(() => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => cancelTimers, [cancelTimers]);

  const hoverOpen = (id, anchor) => {
    cancelTimers();
    if (open?.id === id) return; // already showing it (e.g. the pointer moved onto the pop-up)
    openTimer.current = setTimeout(
      () => setOpen((o) => (o?.pinned ? o : { id, anchor, pinned: false })),
      HOVER_OPEN_DELAY_MS
    );
  };

  const hoverLeave = () => {
    cancelTimers();
    closeTimer.current = setTimeout(() => setOpen((o) => (o && !o.pinned ? null : o)), CLOSE_DELAY_MS);
  };

  const toggleOpen = (id, anchor) => {
    cancelTimers();
    setOpen((o) => (o?.pinned && o.id === id ? null : { id, anchor, pinned: true }));
  };

  const closePopover = useCallback(
    ({ restoreFocus } = {}) => {
      cancelTimers();
      if (restoreFocus) open?.anchor?.focus();
      setOpen(null);
    },
    [open, cancelTimers]
  );

  return { open, setOpen, hoverOpen, hoverLeave, toggleOpen, closePopover, cancelTimers };
}
