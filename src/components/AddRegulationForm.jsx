/**
 * AddRegulationForm - Srinivas's 10-field Add Regulation form.
 *
 * M5 (approved design, Nov 17):
 *  - T035 (FR-5.2) classification help: FieldSuggestions at the top. A
 *    suggestion is applied only when the SME clicks Use; every field stays
 *    editable afterwards.
 *  - T034 (FR-5.1) duplicate check: on Save, POST /regulations/check-duplicates
 *    runs first. A likely duplicate opens DuplicateCheckDialog and nothing is
 *    saved until the SME chooses "Save as a new regulation". A related
 *    regulation (amendment, later version) is shown as a note after saving.
 *    The server also refuses an unconfirmed clear match (409), so the box
 *    appears even if the check itself failed. If the check can't run at all,
 *    the save goes ahead as before (OPEN-9: the AI never blocks a save).
 *
 * v0.14.0 (task 4b, DL-27): the save sends the Related ids too, so the new
 * regulation is linked to the earlier ones (relatedTo) and shown directly
 * below them on the Roadmap and Dashboard.
 *
 * v0.14.0 (task 11; Business Owner, Dec 9; M5 test notes): Cancel beside
 * Save returns to the Roadmap. If anything has been entered, it first asks
 * "Discard this regulation?" (Discard / Keep editing; Escape keeps editing).
 *
 * v0.16.0 (T068, DL-15 (7)): Business Units are optional. With none ticked the
 * regulation is Generic, and the form says so. If the list of units didn't
 * load, the save is held, so nothing becomes Generic by accident.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchBusinessUnits } from '../api/businessUnitsApi';
import { createRegulation, isPossibleDuplicate, uploadRegulationDocument, RegulationApiError } from '../api/regulationsApi';
import { checkDuplicates, fetchAiStatus } from '../api/aiApi';
import { SHOW_ROADMAP_DASHBOARD_OPTION } from '../constants/features';
import ErrorBanner from './ErrorBanner';
import DomainSelect from './DomainSelect';
import RegionSelect from './RegionSelect';
import DateField from './DateField';
import StateSelect from './StateSelect';
import CountrySelect from './CountrySelect';
import { USA } from '../constants/countryList';
import { countryName } from '../utils/countries';
import { includesUSA, locationPayload } from '../utils/locations';
import FilePicker from './FilePicker';
import FieldSuggestions from './FieldSuggestions';
import DuplicateCheckDialog from './DuplicateCheckDialog';
import { documentProblem } from '../constants/documents';
import { formatDueDate, parseDueDate } from '../utils/roadmapDates';
import { GENERIC_HINT } from '../utils/generic';

function dueText(iso) {
  const d = parseDueDate(iso);
  return d ? formatDueDate(d) : '';
}

export default function AddRegulationForm({ onRegulationAdded }) {
  const { idToken, claims } = useAuth();
  const navigate = useNavigate();

  const [businessUnits, setBusinessUnits] = useState([]);
  const [buLoadError, setBuLoadError] = useState(null);

  // Fields in the iWant doc's literal order.
  const [title, setTitle] = useState('');
  const [abbreviatedTitle, setAbbreviatedTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  // v0.13.0 (task 3): the typed due date; its message shows when Save is pressed.
  const [dueOk, setDueOk] = useState(true);
  const [showDueError, setShowDueError] = useState(false);
  const [domain, setDomain] = useState('');
  // v0.13.0: lists (tasks 1-2). The USA stays the default country.
  const [countries, setCountries] = useState([USA]);
  const [regions, setRegions] = useState([]);
  const [states, setStates] = useState([]);
  const [selectedBuIds, setSelectedBuIds] = useState([]);
  const [notes, setNotes] = useState('');
  // Default Yes (Srinivas, testing feedback Oct 26; OPEN-13 default part).
  const [addToRoadmapDashboard, setAddToRoadmapDashboard] = useState(true);

  const [uploadedDocs, setUploadedDocs] = useState([]); // [{file_name, gcs_uri, ...}]
  const [uploadError, setUploadError] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false); // T034: duplicate check running
  const [duplicateResult, setDuplicateResult] = useState(null); // T034: open box
  const [submitError, setSubmitError] = useState(null);
  const [lastCreated, setLastCreated] = useState(null);
  const [lastRelated, setLastRelated] = useState([]); // T034: related regulations, shown after saving
  // Bumped on reset (and when a suggestion is used) so the Domain and Region
  // fields re-read their value, including an "Other" name.
  const [formKey, setFormKey] = useState(0);
  // The suggestion panel is cleared with the form after a save.
  const [suggestKey, setSuggestKey] = useState(0);
  // v0.14.0 (task 11): the "Discard this regulation?" question after Cancel.
  const [confirmCancel, setConfirmCancel] = useState(false);
  const keepEditingRef = useRef(null);
  const cancelRef = useRef(null);
  // v0.14.0 (task 4a): the Save button disables itself while the duplicate
  // check runs, so the box can't hand focus back to it on its own.
  const submitRef = useRef(null);

  const canConfigure = claims?.role === 'admin' || claims?.role === 'sme';
  // v0.13.0 (task 11; T082, DL-27): "Suggest fields" shows only when the server has it on.
  const [suggestOn, setSuggestOn] = useState(false);
  useEffect(() => {
    if (!idToken) return undefined;
    let cancelled = false;
    fetchAiStatus(idToken)
      .then((s) => {
        if (!cancelled) setSuggestOn(s?.suggestFields === true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [idToken]);

  useEffect(() => {
    if (!idToken) return;
    fetchBusinessUnits(idToken)
      .then(setBusinessUnits)
      .catch(() => setBuLoadError('Failed to load Business Units for tagging.'));
  }, [idToken]);

  const unitNames = Object.fromEntries(businessUnits.map((bu) => [bu.id, bu.label || bu.code || bu.id]));

  const toggleBu = (buId) => {
    setSelectedBuIds((prev) =>
      prev.includes(buId) ? prev.filter((id) => id !== buId) : [...prev, buId]
    );
  };

  // T035: apply one suggestion the SME chose to use.
  const applySuggestion = (field, s) => {
    if (field === 'domain') {
      setDomain(s.value === 'Other' ? s.otherName : s.value);
      setFormKey((k) => k + 1);
    } else if (field === 'region') {
      const name = (s.value === 'Other' ? s.otherName : s.value || '').trim();
      if (name) setRegions((prev) => (prev.some((r) => r.toLowerCase() === name.toLowerCase()) ? prev : [...prev, name]));
    } else if (field === 'country') {
      // The suggestion is plain text ("United States"): add it when it is on the list.
      const name = countryName(s.value);
      if (name) setCountries((prev) => (prev.includes(name) ? prev : [...prev, name]));
    } else if (field === 'businessUnits') {
      const ids = s.value
        .map((b) => businessUnits.find((bu) => bu.code === b.code || bu.id === b.code)?.id)
        .filter(Boolean);
      setSelectedBuIds((prev) => [...new Set([...prev, ...ids])]);
    }
  };

  const handleFiles = async (files) => {
    setUploadError(null);

    for (const file of files) {
      const problem = documentProblem(file);
      if (problem) {
        setUploadError(problem);
        continue;
      }

      setUploading(true);
      try {
        const meta = await uploadRegulationDocument(idToken, file);
        setUploadedDocs((prev) => [...prev, meta]);
      } catch (err) {
        setUploadError(err instanceof RegulationApiError ? err.message : `Failed to upload "${file.name}".`);
      } finally {
        setUploading(false);
      }
    }
  };

  const removeUploadedDoc = (gcsUri) => {
    setUploadedDocs((prev) => prev.filter((d) => d.gcs_uri !== gcsUri));
  };

  const resetForm = () => {
    setTitle('');
    setAbbreviatedTitle('');
    setDueDate('');
    setDueOk(true);
    setShowDueError(false);
    setDomain('');
    setCountries([USA]);
    setRegions([]);
    setStates([]);
    setSelectedBuIds([]);
    setNotes('');
    setAddToRoadmapDashboard(true);
    setUploadedDocs([]);
    setFormKey((k) => k + 1);
    setSuggestKey((k) => k + 1);
    setConfirmCancel(false);
  };

  const entry = () => ({
    title: title.trim(),
    abbreviatedTitle: abbreviatedTitle.trim(),
    dueDate,
    domain: domain.trim(),
    ...locationPayload({ regions, states, countries }),
    businessUnitIds: selectedBuIds,
    notes: notes.trim(),
  });

  // Creates the regulation. confirmedIds: the regulations the SME confirmed are different.
  const save = async (confirmedIds, related) => {
    setSubmitting(true);
    try {
      const result = await createRegulation(idToken, {
        ...entry(),
        documents: uploadedDocs,
        addToRoadmapDashboard,
        confirmedNotDuplicateOf: confirmedIds,
        relatedTo: (related || []).map((r) => r.id),
      });
      setDuplicateResult(null);
      setLastCreated(result);
      setLastRelated(related || []);
      resetForm();
      onRegulationAdded?.(result);
    } catch (err) {
      if (isPossibleDuplicate(err)) {
        // The server found a clear match the check didn't report (e.g. the check couldn't run).
        setDuplicateResult({
          likelyDuplicates: err.detail.likelyDuplicates || [],
          related: [],
          needsConfirmation: true,
          otherBusinessUnit: false,
          note: '',
        });
      } else {
        setDuplicateResult(null);
        setSubmitError(err instanceof RegulationApiError && typeof err.detail === 'string' && err.detail
          ? err.message
          : 'Failed to create regulation.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setLastCreated(null);
    setLastRelated([]);

    if (!dueOk || !dueDate) {
      // v0.13.0: say why, next to the field, instead of the browser stopping silently.
      setShowDueError(true);
      document.getElementById('reg_due_date')?.focus();
      return;
    }
    if (!domain.trim()) {
      setSubmitError('Select a domain, or choose Other and name it.');
      return;
    }
    if (selectedBuIds.length === 0 && businessUnits.length === 0) {
      setSubmitError('The Business Units haven’t loaded, so they can’t be tagged. Reload the page and try again.');
      return;
    }

    // T034: check for duplicates first. If the check itself fails, save as
    // before; the server still stops a clear match (409 above).
    setChecking(true);
    let check;
    try {
      check = await checkDuplicates(idToken, entry());
    } catch {
      check = null;
    } finally {
      setChecking(false);
    }
    if (check?.needsConfirmation) {
      setDuplicateResult(check);
      return;
    }
    await save([], check?.related);
  };

  if (!canConfigure) {
    return (
      <p className="text-body text-text-tertiary dark:text-slate-300">
        Only Admin or SME accounts can add regulations.
      </p>
    );
  }

  const busy = submitting || uploading || checking;

  // v0.14.0 (task 11): anything entered beyond the defaults (USA, Yes).
  const hasInput = Boolean(
    title.trim() || abbreviatedTitle.trim() || dueDate || !dueOk || domain.trim() || notes.trim()
    || regions.length || states.length || selectedBuIds.length || uploadedDocs.length
    || countries.length !== 1 || countries[0] !== USA || !addToRoadmapDashboard
  );

  const leave = () => navigate('/roadmap');

  const handleCancel = () => {
    if (hasInput) {
      setConfirmCancel(true);
      // Focus the safe choice once the question is on screen.
      setTimeout(() => keepEditingRef.current?.focus(), 0);
    } else {
      leave();
    }
  };

  const keepEditing = () => {
    setConfirmCancel(false);
    setTimeout(() => cancelRef.current?.focus(), 0);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      {suggestOn && <FieldSuggestions key={suggestKey} onUse={applySuggestion} />}

      <div>
        <label htmlFor="reg_title" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Title
        </label>
        <input
          id="reg_title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Add the name of the regulation"
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="reg_abbreviated_title" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Abbreviated Title <span className="normal-case text-text-tertiary dark:text-slate-300">(optional)</span>
        </label>
        <input
          id="reg_abbreviated_title"
          value={abbreviatedTitle}
          onChange={(e) => setAbbreviatedTitle(e.target.value)}
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="reg_due_date" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Due Date for Implementation
        </label>
        <DateField
          id="reg_due_date"
          value={dueDate}
          onChange={setDueDate}
          onValidityChange={setDueOk}
          showError={showDueError}
          required
        />
      </div>

      <div>
        <label htmlFor="reg_domain" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Domain
        </label>
        <DomainSelect key={formKey} id="reg_domain" value={domain} onChange={setDomain} required />
      </div>

      <div>
        <label htmlFor="reg_country" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Country <span className="normal-case text-text-tertiary dark:text-slate-300">(optional, one or more)</span>
        </label>
        <CountrySelect id="reg_country" value={countries} onChange={setCountries} />
      </div>

      {includesUSA(countries) && (
        <div>
          <label htmlFor="reg_state" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
            State <span className="normal-case text-text-tertiary dark:text-slate-300">(optional, one or more)</span>
          </label>
          <StateSelect id="reg_state" value={states} onChange={setStates} />
        </div>
      )}

      <div>
        <label htmlFor="reg_region" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Region <span className="normal-case text-text-tertiary dark:text-slate-300">(optional, one or more)</span>
        </label>
        <RegionSelect id="reg_region" value={regions} onChange={setRegions} />
      </div>

      <div>
        <span id="bu-tag-label" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Business Units Impacted <span className="normal-case text-text-tertiary dark:text-slate-300">(optional, one or more)</span>
        </span>
        <ErrorBanner message={buLoadError} />
        {businessUnits.length === 0 && !buLoadError && (
          <p className="text-body text-text-tertiary dark:text-slate-300">Loading Business Units...</p>
        )}
        <div className="space-y-1.5" role="group" aria-labelledby="bu-tag-label">
          {businessUnits.map((bu) => (
            <label key={bu.id} className="flex items-center gap-2 text-body text-text-primary dark:text-white">
              <input
                type="checkbox"
                checked={selectedBuIds.includes(bu.id)}
                onChange={() => toggleBu(bu.id)}
                className="rounded border-border-default dark:border-border-dark focus:ring-2 focus:ring-brand-teal"
              />
              <span className="cfr text-brand-teal dark:text-teal-300">{bu.code}</span>
              <span className="text-text-secondary dark:text-slate-400">{bu.label}</span>
            </label>
          ))}
        </div>
        {/* v0.16.0 (T068): announced when the last unit is unticked. */}
        <p role="status" className="mt-1.5 text-xs text-text-secondary dark:text-slate-300 empty:mt-0">
          {businessUnits.length > 0 && selectedBuIds.length === 0 ? GENERIC_HINT : ''}
        </p>
      </div>

      <div>
        <label htmlFor="reg_notes" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Notes <span className="normal-case text-text-tertiary dark:text-slate-300">(optional)</span>
        </label>
        <textarea
          id="reg_notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Enter any notes"
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="reg_documents" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Upload Documents <span className="normal-case text-text-tertiary dark:text-slate-300">(optional)</span>
        </label>
        <FilePicker id="reg_documents" onFiles={handleFiles} busy={uploading} />
        <p role="status" className="sr-only">{uploading ? 'Uploading…' : ''}</p>
        <ErrorBanner message={uploadError} />
        {uploadedDocs.length > 0 && (
          <ul className="mt-2 space-y-1">
            {uploadedDocs.map((doc) => (
              <li key={doc.gcs_uri} className="flex items-center justify-between text-body text-text-secondary dark:text-slate-400">
                <span>{doc.file_name} ({Math.round(doc.size_bytes / 1024)} KB)</span>
                <button
                  type="button"
                  onClick={() => removeUploadedDoc(doc.gcs_uri)}
                  aria-label={`Remove ${doc.file_name}`}
                  className="text-status-action-text dark:text-red-400 text-label px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* v0.13.0 (task 11; T074, DL-16): hidden; saved as Yes. constants/features.js turns it back on. */}
      {SHOW_ROADMAP_DASHBOARD_OPTION && (
      <fieldset>
        <legend className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Add to Roadmap and Dashboard
        </legend>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-body text-text-primary dark:text-white">
            <input
              type="radio"
              name="add_to_roadmap_dashboard"
              checked={addToRoadmapDashboard === true}
              onChange={() => setAddToRoadmapDashboard(true)}
              className="focus:ring-2 focus:ring-brand-teal"
            />
            Yes
          </label>
          <label className="flex items-center gap-2 text-body text-text-primary dark:text-white">
            <input
              type="radio"
              name="add_to_roadmap_dashboard"
              checked={addToRoadmapDashboard === false}
              onChange={() => setAddToRoadmapDashboard(false)}
              className="focus:ring-2 focus:ring-brand-teal"
            />
            No
          </label>
        </div>
      </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          ref={submitRef}
          type="submit"
          disabled={busy}
          className="bg-brand-teal text-white rounded-md px-4 py-2 text-body font-medium disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:ring-offset-2 dark:focus:ring-offset-slate-900"
        >
          {checking ? 'Checking for duplicates…' : submitting ? 'Saving...' : 'Add Regulation'}
        </button>
        <button
          ref={cancelRef}
          type="button"
          onClick={handleCancel}
          disabled={submitting}
          aria-expanded={hasInput ? confirmCancel : undefined}
          aria-controls={hasInput ? 'add-reg-discard' : undefined}
          className="rounded-md px-4 py-2 text-body border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 bg-white dark:bg-transparent hover:bg-surface-muted dark:hover:bg-slate-800 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          Cancel
        </button>
      </div>
      {confirmCancel && (
        <div
          id="add-reg-discard"
          role="alertdialog"
          aria-labelledby="add-reg-discard-title"
          aria-describedby="add-reg-discard-text"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              keepEditing();
            }
          }}
          className="max-w-md rounded-md border border-border-default dark:border-border-dark bg-white dark:bg-surface-muted-dark px-4 py-3 space-y-3"
        >
          <p id="add-reg-discard-title" className="text-body font-semibold text-text-primary dark:text-white">
            Discard this regulation?
          </p>
          <p id="add-reg-discard-text" className="text-body text-text-secondary dark:text-slate-300">
            What you entered will not be saved.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={leave}
              className="rounded-md px-3 py-1.5 text-body font-medium bg-red-700 text-white hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              Discard
            </button>
            <button
              ref={keepEditingRef}
              type="button"
              onClick={keepEditing}
              className="rounded-md px-3 py-1.5 text-body border border-border-default dark:border-slate-400 text-text-primary dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              Keep editing
            </button>
          </div>
        </div>
      )}
      <p role="status" className="sr-only">{checking ? 'Checking whether this regulation is already in Regulator.' : ''}</p>

      <ErrorBanner message={submitError} />

      {lastCreated && (
        <div role="status" className="bg-status-compliant-bg border-status-compliant-border text-green-700 border rounded-md px-3 py-2 text-body space-y-1">
          <p>&ldquo;{lastCreated.title}&rdquo; created.</p>
          <p className="text-label">
            Date of entry: <span className="cfr">{new Date(lastCreated.createdAt).toLocaleString()}</span>
          </p>
          {lastRelated.length > 0 && (
            <div className="pt-1 text-text-primary dark:text-slate-100">
              <p className="text-label font-semibold">Related, you may want to check:</p>
              <ul className="list-disc pl-5">
                {lastRelated.map((r) => (
                  <li key={r.id}>
                    <a
                      href={`/dashboard?reg=${encodeURIComponent(r.id)}`}
                      className="text-brand-teal dark:text-teal-300 underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded"
                    >
                      {r.abbreviatedTitle || r.title}
                    </a>
                    {r.dueDate && <> (due {dueText(r.dueDate)})</>}
                    {r.reason && <span className="text-text-secondary dark:text-slate-300"> &middot; {r.reason}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {duplicateResult && (
        <DuplicateCheckDialog
          result={duplicateResult}
          unitNames={unitNames}
          saving={submitting}
          onSaveAnyway={(ids) => save(ids, duplicateResult.related)}
          onClose={() => {
            setDuplicateResult(null);
            requestAnimationFrame(() => submitRef.current?.focus());
          }}
        />
      )}
    </form>
  );
}
