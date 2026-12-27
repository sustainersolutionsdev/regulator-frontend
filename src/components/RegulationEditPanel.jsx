import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { addRegulationDocument, updateRegulation, removeRegulation, RegulationApiError } from '../api/regulationsApi';
import DomainSelect from './DomainSelect';
import RegionSelect from './RegionSelect';
import DateField from './DateField';
import { SHOW_ROADMAP_DASHBOARD_OPTION } from '../constants/features';
import StateSelect from './StateSelect';
import CountrySelect from './CountrySelect';
import { countriesOf, includesUSA, locationPayload, regionsOf, statesOf } from '../utils/locations';
import FilePicker from './FilePicker';
import { documentProblem } from '../constants/documents';
import ErrorBanner from './ErrorBanner';
import DocumentRemoveControl from './DocumentRemoveControl';
import { useRemovedDocuments } from '../utils/useRemovedDocuments';
import OptionCombobox from './OptionCombobox';
import { relatedChoices } from '../utils/relatedOrder';
import { GENERIC_HINT, GENERIC_LABEL, GENERIC, switchWarning } from '../utils/generic';

/**
 * RegulationEditPanel - edit or remove one regulation (T014, FR-1.4).
 *
 * Opened from the Roadmap timeline, the monthly calendar and (v0.14.0,
 * task 1) the Dashboard. Admin and SME
 * only (Srinivas, Oct 13 2026); callers render the trigger for those roles
 * only, and the backend refuses everyone else with 403 regardless.
 *
 * No compliance status here (DL-8, Srinivas Oct 16 2026): status is per
 * Business Unit and is set on the Dashboard (UnitStatusDialog, T065), by Admin/SME
 * for any unit and by Users for their own. T018's single-status section was
 * removed in T020.
 *
 * Remove is a soft delete: the regulation disappears from every screen but
 * is never erased, and the change is audited (NFR-8, NFR-2).
 *
 * Supporting documents: listed here, and Admin/SME can add regulation-wide
 * documents (Srinivas, Oct 24 US, item 6). A document is saved as soon as
 * it is added; closing the panel then refreshes the screen behind it.
 * v0.14.0 (task 1; November feedback 9, 12a, 22a): every document, the whole
 * regulation's and each unit's, also has Remove (DocumentRemoveControl),
 * which archives it straight away; closing then refreshes the screen too.
 *
 * Built on the native <dialog> element: showModal() gives focus trapping,
 * Esc-to-close and an inert background without extra code.
 *
 * Props:
 *   regulation     the record to edit (as returned by GET /regulations)
 *   businessUnits  [{ code, label }] for the tenant
 *   onClose()      called when the panel closes without a change
 *   onSaved(info)  called after a successful save or removal, or on closing
 *                  after a document was added or removed. v0.14.0: info is
 *                  { removed: true } when the regulation itself was removed.
 *   regulations    v0.15.0: every regulation on the screen, for "Related to"
 *                  (left out: the field isn't shown)
 *
 * v0.15.0 (v0.14.0 test note 6): "Related to" links this regulation to
 * earlier ones (an amendment, a revision), so regulations added before
 * v0.14.0 can be grouped too: it then sits directly below them on the
 * Roadmap and the Dashboard. Saved as related_to (the server refuses a
 * loop); no alert email.
 *
 * v0.16.0 (T068, DL-15 (7)): Business Units are optional; with none the
 * regulation is Generic. Changing between Generic and units shows what will
 * happen to the current statuses before saving (brief G4).
 */

const fieldLabel = 'block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1';
const fieldInput =
  'w-full text-body bg-surface-page dark:bg-surface-muted-dark border border-border-default dark:border-border-dark rounded-md px-3 py-2 text-text-primary dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-teal';

function initialForm(reg) {
  return {
    title: reg.title || '',
    abbreviatedTitle: reg.abbreviatedTitle || '',
    dueDate: (reg.dueDate || '').slice(0, 10),
    domain: reg.domain || '',
    // v0.13.0: lists (tasks 1-2)
    countries: countriesOf(reg),
    regions: regionsOf(reg),
    states: statesOf(reg),
    businessUnitIds: [...(reg.businessUnitIds || [])],
    notes: reg.notes || '',
    addToRoadmapDashboard: reg.addToRoadmapDashboard === true,
    relatedTo: [...(reg.relatedTo || [])], // v0.15.0: ids
  };
}

// Maps form state to the API's snake_case fields, sending only what changed.
function changedFields(original, form) {
  const map = {
    title: 'title',
    abbreviatedTitle: 'abbreviated_title',
    dueDate: 'due_date',
    domain: 'domain',
    notes: 'notes',
    addToRoadmapDashboard: 'add_to_roadmap_dashboard',
  };
  const out = {};
  for (const [key, apiKey] of Object.entries(map)) {
    const next = typeof form[key] === 'string' ? form[key].trim() : form[key];
    if (next !== original[key]) out[apiKey] = next;
  }
  const same = (x, y) => [...x].map((v) => v.toLowerCase()).sort().join('|') === [...y].map((v) => v.toLowerCase()).sort().join('|');
  if (!same(original.businessUnitIds, form.businessUnitIds)) out.business_unit_ids = form.businessUnitIds;
  // v0.13.0: the three lists go together when any of them changed (states
  // are dropped when the USA is no longer a country).
  const before = locationPayload(original);
  const after = locationPayload(form);
  if (['regions', 'states', 'countries'].some((k) => !same(before[k], after[k]))) Object.assign(out, after);
  if (!same(original.relatedTo, form.relatedTo)) out.related_to = form.relatedTo; // v0.15.0
  return out;
}

export default function RegulationEditPanel({ regulation, businessUnits, regulations, onClose, onSaved }) {
  const { idToken } = useAuth();
  const dialogRef = useRef(null);
  const titleId = useId();
  const confirmId = useId();
  const ids = {
    title: useId(),
    abbr: useId(),
    due: useId(),
    domain: useId(),
    country: useId(),
    state: useId(),
    region: useId(),
    notes: useId(),
    related: useId(),
    relatedHint: useId(),
    docs: useId(),
  };

  const [original] = useState(() => initialForm(regulation));
  // v0.15.0: "Related to" choices (other regulations, labelled by name and due month).
  const related = useMemo(() => relatedChoices(regulation, regulations), [regulation, regulations]);
  const [form, setForm] = useState(() => initialForm(regulation));
  const [saving, setSaving] = useState(false);
  const [dueOk, setDueOk] = useState(true);
  const [showDueError, setShowDueError] = useState(false);
  const [error, setError] = useState(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [docs, setDocs] = useState(() => (regulation.documents || []).filter((d) => !d.hidden));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadNote, setUploadNote] = useState('');
  const [docsChanged, setDocsChanged] = useState(false);
  // Documents are saved on upload or removal, so after either, closing counts as a change.
  const close = () => (docsChanged ? onSaved() : onClose());
  const { isGone: isDocGone, notice: docNotice, markRemoved: markDocRemoved, focusRef: docsHeadingRef } = useRemovedDocuments(() => {
    setDocsChanged(true);
    setUploadNote('');
  });
  const shownDocs = docs.filter((d) => !isDocGone(d));

  const addDocuments = async (files) => {
    setUploadError(null);
    setUploadNote('');
    for (const file of files) {
      const problem = documentProblem(file);
      if (problem) {
        setUploadError(problem);
        continue;
      }
      setUploading(true);
      try {
        const doc = await addRegulationDocument(idToken, regulation.id, null, file);
        setDocs((prev) => [...prev, doc]);
        setDocsChanged(true);
        setUploadNote(`Added "${doc.fileName}".`);
      } catch (err) {
        setUploadError(err instanceof RegulationApiError ? err.message : `Failed to add "${file.name}".`);
      } finally {
        setUploading(false);
      }
    }
  };

  // Open as a modal on mount; on unmount, close it and hand focus back to
  // whatever opened the panel (or to <main> if that element is gone, e.g.
  // the regulation was just removed) so keyboard users aren't dropped.
  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
      const target = opener && opener.isConnected ? opener : document.getElementById('main-content');
      target?.focus();
    };
  }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const toggleBu = (code) =>
    set({
      businessUnitIds: form.businessUnitIds.includes(code)
        ? form.businessUnitIds.filter((c) => c !== code)
        : [...form.businessUnitIds, code],
    });

  const changes = changedFields(original, form);
  const hasChanges = Object.keys(changes).length > 0;
  const unitWarning = switchWarning(original.businessUnitIds, form.businessUnitIds); // v0.16.0 (T068)

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    if (!dueOk || !form.dueDate) {
      // v0.13.0 (task 3): say why, next to the field.
      setShowDueError(true);
      document.getElementById(ids.due)?.focus();
      return;
    }
    if (!form.domain.trim()) {
      setError('Select a domain, or choose Other and name it.');
      return;
    }
    if (!hasChanges) {
      close();
      return;
    }
    setSaving(true);
    try {
      await updateRegulation(idToken, regulation.id, changes);
      onSaved();
    } catch (err) {
      setError(err instanceof RegulationApiError ? formatDetail(err) : 'Failed to save changes.');
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setError(null);
    setSaving(true);
    try {
      await removeRegulation(idToken, regulation.id);
      onSaved({ removed: true });
    } catch (err) {
      setError(err instanceof RegulationApiError ? formatDetail(err) : 'Failed to remove the regulation.');
      setSaving(false);
      setConfirmingRemove(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!saving && !uploading) close();
      }}
      className="m-0 ml-auto h-full max-h-none w-full max-w-lg p-0 bg-surface-card dark:bg-surface-card-dark text-text-primary dark:text-white border-l border-border-default dark:border-border-dark shadow-2xl backdrop:bg-brand-navy/50"
    >
      <form onSubmit={handleSave} className="flex flex-col h-full">
        <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border-default dark:border-border-dark">
          <div className="min-w-0">
            <h2 id={titleId} className="text-h3 text-brand-navy dark:text-white">
              Edit regulation
            </h2>
            <p className="text-xs text-text-secondary dark:text-slate-400 truncate" title={regulation.title}>
              {regulation.title}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={saving || uploading}
            aria-label="Close"
            className="text-text-secondary dark:text-slate-300 hover:text-brand-teal dark:hover:text-teal-300 text-lg leading-none px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            &times;
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div>
            <label htmlFor={ids.title} className={fieldLabel}>Title *</label>
            <input
              id={ids.title}
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              required
              className={fieldInput}
            />
          </div>

          <div>
            <label htmlFor={ids.abbr} className={fieldLabel}>Abbreviated title</label>
            <input
              id={ids.abbr}
              value={form.abbreviatedTitle}
              onChange={(e) => set({ abbreviatedTitle: e.target.value })}
              className={fieldInput}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={ids.due} className={fieldLabel}>Due date *</label>
              <DateField
                id={ids.due}
                value={form.dueDate}
                onChange={(dueDate) => set({ dueDate })}
                onValidityChange={setDueOk}
                showError={showDueError}
                required
              />
            </div>
            <div>
              <label htmlFor={ids.domain} className={fieldLabel}>Domain *</label>
              <DomainSelect id={ids.domain} value={form.domain} onChange={(domain) => set({ domain })} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={ids.country} className={fieldLabel}>Country</label>
              <CountrySelect id={ids.country} value={form.countries} onChange={(countries) => set({ countries })} />
            </div>
            <div>
              <label htmlFor={ids.region} className={fieldLabel}>Region</label>
              <RegionSelect id={ids.region} value={form.regions} onChange={(regions) => set({ regions })} />
            </div>
            {includesUSA(form.countries) && (
              <div className="col-span-2">
                <label htmlFor={ids.state} className={fieldLabel}>State</label>
                <StateSelect id={ids.state} value={form.states} onChange={(states) => set({ states })} />
              </div>
            )}
          </div>

          <fieldset>
            <legend className={fieldLabel}>Business Units</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {businessUnits.map((bu) => (
                <label key={bu.code} className="flex items-center gap-2 text-body text-text-primary dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={form.businessUnitIds.includes(bu.code)}
                    onChange={() => toggleBu(bu.code)}
                    className="accent-brand-teal"
                  />
                  {bu.label} <span className="text-xs text-text-tertiary dark:text-slate-400">({bu.code})</span>
                </label>
              ))}
            </div>
            <div role="status" className="space-y-1.5 mt-1.5 empty:mt-0">
              {form.businessUnitIds.length === 0 && (
                <p className="text-xs text-text-secondary dark:text-slate-300">{GENERIC_HINT}</p>
              )}
              {unitWarning && (
                <p className="text-xs rounded-md border border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-600 px-3 py-2">
                  <span className="font-semibold">Before you save: </span>
                  {unitWarning}
                </p>
              )}
            </div>
          </fieldset>

          {regulations && related.labels.length > 0 && (
            <div>
              <label htmlFor={ids.related} className={fieldLabel}>Related to (earlier versions)</label>
              <OptionCombobox
                multiple
                id={ids.related}
                value={form.relatedTo.map((id) => related.labelOf(id)).filter(Boolean)}
                onChange={(labels) => set({ relatedTo: labels.map((l) => related.idOf(l)).filter(Boolean) })}
                choices={related.labels}
                noun="regulation"
                nounPlural="regulations"
                allowOther={false}
                describedBy={ids.relatedHint}
              />
              <p id={ids.relatedHint} className="mt-1 text-xs text-text-tertiary dark:text-slate-400">
                For an amendment or a revision: it is shown directly below the regulation it relates to.
              </p>
            </div>
          )}

          <div>
            <label htmlFor={ids.notes} className={fieldLabel}>Notes</label>
            <textarea
              id={ids.notes}
              rows={4}
              value={form.notes}
              onChange={(e) => set({ notes: e.target.value })}
              className={fieldInput}
            />
          </div>

          {/* v0.13.0 (task 11; T074, DL-16): hidden; constants/features.js turns it back on. */}
          {SHOW_ROADMAP_DASHBOARD_OPTION && (
          <fieldset>
            <legend className={fieldLabel}>Add to Roadmap and Dashboard</legend>
            <div className="flex gap-4">
              {[true, false].map((v) => (
                <label key={String(v)} className="flex items-center gap-2 text-body text-text-primary dark:text-slate-200">
                  <input
                    type="radio"
                    name="edit-add-to-roadmap"
                    checked={form.addToRoadmapDashboard === v}
                    onChange={() => set({ addToRoadmapDashboard: v })}
                    className="accent-brand-teal"
                  />
                  {v ? 'Yes' : 'No'}
                </label>
              ))}
            </div>
            {!form.addToRoadmapDashboard && original.addToRoadmapDashboard && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                Saving with &ldquo;No&rdquo; takes this regulation off the Roadmap, calendar and Dashboard.
              </p>
            )}
          </fieldset>
          )}

          <div>
            <p ref={docsHeadingRef} tabIndex={-1} className={`${fieldLabel} focus:outline-none`}>
              Supporting documents
            </p>
            {shownDocs.length === 0 ? (
              <p className="text-body text-text-tertiary dark:text-slate-400">None attached.</p>
            ) : (
              <ul aria-label="Supporting documents" className="space-y-1.5">
                {shownDocs.map((d) => (
                  <li key={d.key || d.gcsUri} className="flex flex-wrap items-center gap-2">
                    <span className="flex-1 min-w-0 truncate text-body text-text-primary dark:text-slate-200" title={d.fileName}>
                      {d.fileName}
                      {d.buCode && (
                        <span className="text-xs text-text-tertiary dark:text-slate-400">
                          {' '}
                          · {d.buCode === GENERIC ? GENERIC_LABEL : businessUnits.find((bu) => bu.code === d.buCode)?.label || d.buCode}
                        </span>
                      )}
                    </span>
                    {d.key && <DocumentRemoveControl regulationId={regulation.id} doc={d} onRemoved={markDocRemoved} />}
                  </li>
                ))}
              </ul>
            )}
            <p role="status" className="mt-1 text-xs text-green-700 dark:text-green-400 empty:mt-0">
              {docNotice}
            </p>
            <div className="mt-2">
              <label htmlFor={ids.docs} className="block text-xs text-text-secondary dark:text-slate-300 mb-1">
                Add a document for the whole regulation (saved straight away)
              </label>
              <FilePicker id={ids.docs} onFiles={addDocuments} busy={uploading} />
              <p role="status" className="mt-1 text-xs text-green-700 dark:text-green-400">
                {uploading ? 'Uploading…' : uploadNote}
              </p>
              <ErrorBanner message={uploadError} />
              <p className="mt-1 text-xs text-text-tertiary dark:text-slate-400">
                Documents for one Business Unit, or for Generic, are added from its status on the Dashboard.
              </p>
            </div>
          </div>

          <ErrorBanner message={error} />
        </div>

        <footer className="px-5 py-4 border-t border-border-default dark:border-border-dark space-y-3">
          {confirmingRemove ? (
            <div role="group" aria-labelledby={confirmId} className="rounded-md border border-status-action-border bg-status-action-bg px-3 py-2.5 space-y-2">
              {/* v0.13.0 (task 8; November feedback 10): the Business Owner's wording. */}
              <p id={confirmId} className="text-body text-red-700 dark:text-red-300">
                Do you want to remove the regulation from the Roadmap and the Dashboard and archive it?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={saving}
                  autoFocus
                  className="bg-status-action-text text-white rounded-md px-3 py-1.5 text-body font-medium disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
                >
                  {saving ? 'Removing...' : 'Confirm remove'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingRemove(false)}
                  disabled={saving}
                  className="rounded-md px-3 py-1.5 text-body border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="bg-brand-teal text-white rounded-md px-4 py-2 text-body font-medium disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={close}
                disabled={saving || uploading}
                className="rounded-md px-4 py-2 text-body border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setConfirmingRemove(true)}
                disabled={saving}
                className="ml-auto text-body text-red-700 dark:text-red-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded px-1"
              >
                Remove regulation
              </button>
            </div>
          )}
        </footer>
      </form>
    </dialog>
  );
}

// FastAPI returns validation problems as a list; show them as one sentence.
function formatDetail(err) {
  return Array.isArray(err.detail) ? err.detail.join('; ') : err.message;
}
