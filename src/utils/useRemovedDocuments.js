import { useCallback, useRef, useState } from 'react';

/**
 * useRemovedDocuments - v0.14.0 (task 1; November feedback 9, 12a, 22a).
 *
 * For a list of documents with Remove (DocumentRemoveControl): hides a
 * removed document straight away, before the screen behind reloads, says
 * so in a status line, and moves focus to the list's heading (focusRef) so
 * keyboard users aren't left on a button that has gone.
 *
 *   const { isGone, notice, markRemoved, focusRef } = useRemovedDocuments(onRemoved);
 */
export function useRemovedDocuments(onRemoved) {
  const [goneKeys, setGoneKeys] = useState([]);
  const [notice, setNotice] = useState('');
  const focusRef = useRef(null);

  const markRemoved = useCallback(
    (doc) => {
      setGoneKeys((keys) => [...keys, doc.key]);
      setNotice(`Removed "${doc.fileName}" and archived it.`);
      requestAnimationFrame(() => focusRef.current?.focus());
      onRemoved?.(doc);
    },
    [onRemoved]
  );

  const isGone = useCallback((doc) => goneKeys.includes(doc.key), [goneKeys]);

  return { isGone, notice, markRemoved, focusRef };
}
