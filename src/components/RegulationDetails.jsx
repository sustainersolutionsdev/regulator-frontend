/**
 * RegulationDetails - everything the SME entered for one regulation, plus its
 * documents to download (Oct 24 meeting, item 3; Niranjan's Roadmap pop-up).
 *
 * Shared by the Roadmap pop-up and the monthly calendar's details, so both
 * show the same fields in the same order. Fields follow Srinivas's Add
 * Regulation form, plus dates (FR-0.8). T066 (Oct 29): the record ID is no
 * longer shown; it is a system code, not something people need.
 *
 * No compliance status here (DL-8): the Roadmap and calendar are timeframe
 * views, and status lives on the Dashboard. "Open on the Dashboard" goes
 * straight to this regulation there (the T025 ?reg= link).
 *
 * Documents: every role can download (FR-2.4); removed (hidden) files are
 * never listed. v0.14.0 (task 1; November feedback 9, 12a, 22a): when the
 * caller passes onDocumentRemoved (Admin/SME only), each document also has
 * Remove (DocumentRemoveControl), which archives it.
 * v0.14.0 (task 4b): relatedText ("Related to ...") shows under the names
 * when the regulation is a new version of one still in Regulator.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { downloadRegulationDocument, RegulationApiError } from '../api/regulationsApi';
import { formatTimestamp, isWholeRegulationDocument, visibleDocuments } from '../utils/dashboardTable';
import { GENERIC, unitWithCode, unitsOf } from '../utils/generic';
import { formatDueDate, parseDueDate } from '../utils/roadmapDates';
import CountryFlag from './CountryFlag';
import { countriesOf, includesUSA, joinList, regionsOf, statesOf } from '../utils/locations';
import ErrorBanner from './ErrorBanner';
import DocumentRemoveControl from './DocumentRemoveControl';
import { useRemovedDocuments } from '../utils/useRemovedDocuments';

function Field({ label, children }) {
  return (
    <>
      <dt className="text-text-tertiary dark:text-slate-400">{label}</dt>
      <dd className="text-text-primary dark:text-slate-200 min-w-0 break-words">{children}</dd>
    </>
  );
}

export default function RegulationDetails({ reg, buLabelByCode, headingId, showDashboardLink = true, onDocumentRemoved, relatedText = '', children }) {
  const { idToken } = useAuth();
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState(null);

  const abbreviation = (reg.abbreviatedTitle || '').trim();
  const due = reg.due || parseDueDate(reg.dueDate);
  // v0.16.0 (T068): "Generic" when the regulation has no Business Unit.
  const buLabels = unitsOf(reg).map((code) => (code === GENERIC ? 'Generic (no Business Unit)' : unitWithCode(code, buLabelByCode)));
  // T064: on the Dashboard each unit's documents are listed under its status,
  // so this list keeps only the documents for the whole regulation.
  const { isGone: isDocGone, notice: docNotice, markRemoved: markDocRemoved, focusRef: docsHeadingRef } = useRemovedDocuments(onDocumentRemoved);
  const docs = visibleDocuments(reg).filter((d) => (showDashboardLink || isWholeRegulationDocument(reg, d)) && !isDocGone(d));

  const download = async (doc) => {
    if (busyKey) return; // aria-disabled, not disabled: focus must stay on the button
    setError(null);
    setBusyKey(doc.key);
    try {
      await downloadRegulationDocument(idToken, reg.id, doc);
    } catch (err) {
      setError(err instanceof RegulationApiError && err.message ? err.message : 'Failed to download the document.');
    } finally {
      setBusyKey(null);
    }
  };

  // v0.13.0: lists (tasks 1-2)
  const countries = countriesOf(reg);
  const states = statesOf(reg);

  return (
    <div className="text-left">
      <h3 id={headingId} className="text-body font-semibold text-text-primary dark:text-white leading-snug pr-6">
        {reg.title}
      </h3>
      {abbreviation && abbreviation !== reg.title && (
        <p className="text-xs text-text-secondary dark:text-slate-300 mt-0.5">{abbreviation}</p>
      )}
      {relatedText && <p className="text-xs italic text-text-secondary dark:text-slate-300 mt-0.5">{relatedText}</p>}

      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <Field label="Due">{due ? formatDueDate(due) : 'Not set'}</Field>
        <Field label="Domain">{reg.domain || 'Not specified'}</Field>
        <Field label="Country">
          {countries.length ? (
            <span className="inline-flex items-center gap-1.5 flex-wrap">
              <CountryFlag country={countries} />
              {joinList(countries)}
            </span>
          ) : (
            'Not specified'
          )}
        </Field>
        {(states.length > 0 || includesUSA(countries)) && <Field label="State">{joinList(states)}</Field>}
        <Field label="Region">{joinList(regionsOf(reg))}</Field>
        <Field label="Business Units">{buLabels.join(', ')}</Field>
        <Field label="Added">{formatTimestamp(reg.createdAt) || 'Unknown'}</Field>
        <Field label="Last updated">{formatTimestamp(reg.lastUpdated) || 'Unknown'}</Field>
      </dl>

      {/* T064: the Dashboard's status by Business Unit, before the notes. */}
      {children}

      <div className="mt-2.5 pt-2 border-t border-border-default dark:border-border-dark">
        <p className="text-label uppercase text-text-tertiary dark:text-slate-300">Notes</p>
        <p className="mt-0.5 text-xs text-text-primary dark:text-slate-200 whitespace-pre-line break-words">
          {(reg.notes || '').trim() || 'None'}
        </p>
      </div>

      <div className="mt-2.5 pt-2 border-t border-border-default dark:border-border-dark">
        <p ref={docsHeadingRef} tabIndex={-1} className="text-label uppercase text-text-tertiary dark:text-slate-300 focus:outline-none">
          {showDashboardLink ? 'Documents' : 'Documents for the whole regulation'}
          {docs.length > 0 ? ` (${docs.length})` : ''}
        </p>
        {docs.length === 0 ? (
          <p className="mt-0.5 text-xs text-text-secondary dark:text-slate-300">None attached.</p>
        ) : (
          <ul className="mt-1 space-y-1" aria-label="Documents">
            {docs.map((doc) => (
              <li key={doc.key} className="flex flex-wrap items-center gap-2">
                <span className="flex-1 min-w-0 truncate text-xs text-text-primary dark:text-slate-200" title={doc.fileName}>
                  {doc.fileName}
                  {doc.buCode && (
                    <span className="text-text-tertiary dark:text-slate-400"> · {buLabelByCode[doc.buCode] || doc.buCode}</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => download(doc)}
                  aria-disabled={busyKey === doc.key}
                  aria-label={`Download ${doc.fileName}`}
                  className="flex-none text-xs px-2 py-0.5 rounded border border-border-default dark:border-border-dark text-brand-teal dark:text-teal-300 hover:border-brand-teal dark:hover:border-teal-300 aria-disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
                >
                  {busyKey === doc.key ? 'Downloading…' : 'Download'}
                </button>
                {onDocumentRemoved && (
                  <DocumentRemoveControl regulationId={reg.id} doc={doc} onRemoved={markDocRemoved} />
                )}
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="mt-1 text-xs text-green-700 dark:text-green-400 empty:mt-0">
          {docNotice}
        </p>
        <div className="mt-1.5">
          <ErrorBanner message={error} />
        </div>
      </div>

      {/* T064: on the Dashboard the pop-up shows each unit's status itself. */}
      {showDashboardLink && (
      <p className="mt-2.5 pt-2 border-t border-border-default dark:border-border-dark text-xs text-text-secondary dark:text-slate-300">
        Status by Business Unit is on the Dashboard.{' '}
        <Link
          to={`/dashboard?reg=${encodeURIComponent(reg.id)}`}
          className="text-brand-teal dark:text-teal-300 underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded"
        >
          Open on the Dashboard
        </Link>
      </p>
      )}
    </div>
  );
}
