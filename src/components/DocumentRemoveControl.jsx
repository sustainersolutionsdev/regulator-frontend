import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { hideRegulationDocument, RegulationApiError } from '../api/regulationsApi';

/**
 * DocumentRemoveControl - v0.14.0 (task 1; November feedback 9, 12a, 22a).
 *
 * Remove for one document, used in the Edit panel and in the regulation
 * pop-up on the Roadmap and the Dashboard. Admin and SME only: callers
 * render it for those roles only, and the server refuses everyone else
 * (POST /regulations/{id}/documents/hide, 403). Removal is soft: the file
 * is archived, never erased (NFR-8).
 *
 * Remove asks first, in the Business Owner's words: "Do you want to remove
 * the document and archive it?" Focus moves to Confirm remove; Cancel puts
 * it back on Remove. Place it inside a `flex flex-wrap` row: the question
 * takes a line of its own.
 *
 * Props:
 *   regulationId
 *   doc           { key, fileName }
 *   onRemoved(doc)  after the server has archived it
 */
const small =
  'text-xs px-2 py-0.5 rounded border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300 aria-disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal';

export default function DocumentRemoveControl({ regulationId, doc, onRemoved }) {
  const { idToken } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const removeRef = useRef(null);
  const confirmRef = useRef(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
    } else if (returnFocus.current) {
      returnFocus.current = false;
      removeRef.current?.focus();
    }
  }, [confirming]);

  const cancel = () => {
    if (busy) return;
    setError(null);
    returnFocus.current = true;
    setConfirming(false);
  };

  const confirm = async () => {
    if (busy) return; // aria-disabled, not disabled: focus must stay on the button
    setError(null);
    setBusy(true);
    try {
      await hideRegulationDocument(idToken, regulationId, doc.key);
      onRemoved?.(doc);
    } catch (err) {
      setError(err instanceof RegulationApiError && err.message ? err.message : 'Failed to remove the document.');
      setBusy(false);
    }
  };

  if (!confirming) {
    return (
      <button
        ref={removeRef}
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Remove ${doc.fileName}`}
        className="flex-none text-xs px-1 text-red-700 dark:text-red-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded"
      >
        Remove
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={`Confirm removing ${doc.fileName}`}
      onKeyDown={(e) => {
        // Escape answers "no" here rather than closing the whole pop-up or panel.
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          cancel();
        }
      }}
      className="basis-full flex flex-wrap items-center gap-2 rounded-md border border-status-action-border bg-status-action-bg dark:bg-red-950/40 dark:border-red-800 px-2 py-1.5"
    >
      <span className="flex-1 min-w-[10rem] text-xs text-red-700 dark:text-red-300">
        Do you want to remove the document and archive it?
      </span>
      <button ref={confirmRef} type="button" onClick={confirm} aria-disabled={busy} className={small}>
        {busy ? 'Removing…' : 'Confirm remove'}
      </button>
      <button type="button" onClick={cancel} aria-disabled={busy} className={small}>
        Cancel
      </button>
      {error && (
        <p role="alert" className="basis-full text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
