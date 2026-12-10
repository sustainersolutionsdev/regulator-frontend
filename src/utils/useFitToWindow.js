import { useCallback, useEffect, useState } from 'react';

/**
 * useFitToWindow - v0.14.0 (task 8; Nov 29 P7): a scroll box that ends at
 * the bottom of the window, so its sideways scroll bar is always on screen.
 *
 * Returns [ref, maxHeight]. Put `ref` on the box and use maxHeight as its
 * CSS max-height: the room from the box's top (with the page scrolled to the
 * top) to the bottom of the page's scroll area (#main-content), less that
 * area's bottom padding, but never under `min` px. A short table stays
 * short; a long one scrolls inside the box, not the page.
 * Measured again when the window resizes or anything on the page changes
 * size (filters wrapping, a message appearing).
 */
export function useFitToWindow({ min = 320 } = {}) {
  const [el, setEl] = useState(null);
  const [maxHeight, setMaxHeight] = useState(null);

  const measure = useCallback(() => {
    if (!el) return;
    const scroller = el.closest('#main-content') || document.scrollingElement;
    const area = scroller.getBoundingClientRect();
    const top = el.getBoundingClientRect().top - area.top + scroller.scrollTop;
    const padBottom = parseFloat(getComputedStyle(scroller).paddingBottom) || 0;
    const room = Math.floor(scroller.clientHeight - top - padBottom);
    setMaxHeight(Math.max(min, room));
  }, [el, min]);

  useEffect(() => {
    if (!el) return undefined;
    const frame = requestAnimationFrame(measure); // after layout, and never inside the effect itself
    window.addEventListener('resize', measure);
    // Things above the box change size (filters wrap, messages appear).
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    const page = el.closest('#main-content')?.firstElementChild;
    if (observer && page) observer.observe(page);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [el, measure]);

  return [setEl, maxHeight];
}
