/**
 * EditPersonDialog - v0.15.0 (T071, T085; DL-24): Admin/SME change someone's
 * role, Business Units (or All) and, for an SME, domains (or All), from
 * People & Directory.
 *
 * - Nobody changes their own role; the company's only Admin keeps the Admin
 *   role (brief R7). The server checks both and its words show here.
 * - The change reaches the person's screens at their next sign-in or within
 *   an hour; their emails follow at once (brief R6). Said in the dialog.
 * - On save the directory row updates without a reload (onSaved).
 *
 * Native <dialog> (showModal): focus stays inside, Esc = Cancel, focus goes
 * back to the Edit button on close.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { updatePerson, UserApiError } from '../api/usersApi';
import { formFromPerson, scopeErrors, scopePayload } from '../utils/personScope';
import ErrorBanner from './ErrorBanner';
import PersonScopeFields from './PersonScopeFields';

function errorText(err) {
  if (!(err instanceof UserApiError)) return 'Couldn’t save the change. Please try again.';
  return Array.isArray(err.detail) ? err.detail.join(' ') : err.message;
}

const SAME = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default function EditPersonDialog({ person, isSelf, businessUnits, buLoadError, domainOptions, idToken, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const noteId = useId();
  const [form, setForm] = useState(() => formFromPerson(person));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      const target = opener && opener !== document.body && opener.isConnected ? opener : document.getElementById('main-content');
      target?.focus();
    };
  }, []);

  const name = person.displayName || person.email;
  const unchanged = SAME(scopePayload(form), scopePayload(formFromPerson(person)));

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (unchanged) {
      onClose();
      return;
    }
    const problems = scopeErrors(form);
    if (problems.length) {
      setError(problems.join(' '));
      return;
    }
    setSaving(true);
    setError(null);
    const payload = scopePayload(form);
    try {
      const updated = await updatePerson(idToken, person.id, payload);
      onSaved(updated, payload);
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={noteId}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto w-full max-w-lg max-h-[90vh] p-0 overflow-hidden rounded-lg bg-surface-card dark:bg-surface-card-dark text-text-primary dark:text-white border border-border-default dark:border-border-dark shadow-2xl backdrop:bg-brand-navy/50"
    >
      <form onSubmit={save} className="flex flex-col max-h-[90vh]">
        <header className="relative px-5 py-4 pr-12 border-b border-border-default dark:border-border-dark">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close without saving"
            className="absolute top-3 right-3 text-text-secondary dark:text-slate-300 hover:text-brand-teal dark:hover:text-teal-300 text-lg leading-none px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            &times;
          </button>
          <h2 id={titleId} className="text-h3 text-brand-navy dark:text-white">Edit {name}</h2>
          <p className="mt-0.5 text-xs text-text-secondary dark:text-slate-300">{person.email}</p>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <PersonScopeFields
            form={form}
            onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
            businessUnits={businessUnits}
            buLoadError={buLoadError}
            domainOptions={domainOptions}
            roleLockedReason={isSelf ? 'You can’t change your own role. Ask another Admin or SME.' : null}
          />
          <p id={noteId} className="text-xs text-text-secondary dark:text-slate-300 bg-surface-muted dark:bg-surface-muted-dark rounded-md px-3 py-2">
            {isSelf ? 'Your' : 'Their'} screens update at {isSelf ? 'your' : 'their'} next sign-in, or within an hour. Emails follow the change at once.
          </p>
          <ErrorBanner message={error} />
        </div>

        <footer className="flex justify-end gap-2 px-5 py-3 border-t border-border-default dark:border-border-dark">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-body rounded-md border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-200 hover:border-brand-teal hover:text-brand-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            Cancel
          </button>
          <button
            type="submit"
            aria-disabled={saving || undefined}
            className="px-4 py-2 text-body font-medium rounded-md bg-brand-teal text-white hover:bg-teal-700 aria-disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
