import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchRegulations, RegulationApiError } from '../api/regulationsApi';
import { fetchBusinessUnits } from '../api/businessUnitsApi';
import ErrorBanner from '../components/ErrorBanner';
import RegulationFilterBar from '../components/RegulationFilterBar';
import {
  WINDOW_OPTIONS,
  nextSort,
  sortFromParams,
  sortLabel,
  sortRoadmapRows,
  windowFromParams,
  writeSort,
  writeWindow,
} from '../utils/roadmapView';
import { useHoverPopover } from '../utils/useHoverPopover';
import { useSavedRoadmapView } from '../utils/useSavedRoadmapView';
import { regulationsById, relatedDepths, relatedLine } from '../utils/relatedOrder';
import RoadmapViewSwitch from '../components/RoadmapViewSwitch';
import RegulationEditPanel from '../components/RegulationEditPanel';
import RegulationPopover from '../components/RegulationPopover';
import AiSummaryButton from '../components/AiSummaryButton';
import AiSummaryDialog from '../components/AiSummaryDialog';
import InsightSummaryDialog from '../components/InsightSummaryDialog';
import { unitLabelMap } from '../utils/generic';
import { VIEW_SUMMARY_TEXT, roadmapViewFilters } from '../utils/viewSummary';
import CountryFlag from '../components/CountryFlag';
import {
  applyFilters,
  businessUnitOptions,
  countActiveFilters,
  distinctOptions,
  filtersFromSearchParams,
  writeFiltersToSearchParams,
} from '../utils/regulationFilters';
import {
  formatDueDate,
  formatMonthYear,
  partitionByWindow,
  positionInWindow,
} from '../utils/roadmapDates';

/**
 * RegulationRoadmap - Screen 5 (T011 FR-1.1, T012 FR-1.2).
 *
 * X-axis = years, Y-axis = each regulation's Abbreviated Name (full title on
 * hover, focus or tap). Defaults to a 4-year window starting this year; the
 * viewer can switch to 2/6/10 years and move the window earlier or later.
 *
 * Shows only regulations saved with "Add to Roadmap and Dashboard" = Yes.
 * Viewing is tenant-wide for every role (FR-1.4); the backend scopes the
 * list to the caller's own tenant.
 *
 * No compliance status here (DL-8, Srinivas Oct 16 2026): the Roadmap is a
 * timeframe view only - status is per Business Unit and lives on the
 * Dashboard. T018's status markers were removed in T020; markers are teal.
 *
 * Deliberately NOT built here:
 *  - Bars with a start and end. Srinivas's Add Regulation form has a single
 *    Due Date, so each regulation is a point on the timeline at that date.
 *
 * Editing (T014, FR-1.4): Admin and SME get an Edit button on each row that
 * opens RegulationEditPanel (edit fields, or remove). Users get no
 * edit controls here - per Srinivas (Oct 13 2026) they update on the
 * Dashboard only.
 *
 * Regulation pop-up (Oct 24 meeting, item 3): hovering or selecting the
 * regulation - its name or its marker, not the month - opens
 * RegulationPopover with all its details, its documents to download and,
 * for Admin/SME, Edit. A country flag sits beside each name (item 9).
 * v0.14.0 (task 1): Admin/SME can also remove each document there; the data
 * then reloads in place.
 * v0.14.0 (task 4b): a new version sits directly below the earlier one
 * (partitionByWindow); its pop-up says "Related to ...".
 * v0.14.0 (task 2; November feedback 22b): the Regulation header sorts by
 * name, A to Z, then Z to A, then back to by due date. The order is shown on
 * the header and in the list's label, kept in the URL (?sort=az|za) and
 * saved with the Roadmap view. Related regulations sit together only in the
 * due-date order.
 * v0.14.0 (task 6; Nov 29 P1, P2): names show in full, wrapping onto more
 * lines (the row grows to fit), in a wider name column (NAME_COLUMN); the
 * year columns get narrower as a result. Bars, dates and the today line are
 * placed within the timeline part, so they stay aligned. Small screens keep
 * the sideways scroll. A new version also shows "Related to ..." (task 4b).
 *
 * Each row shows the regulation's name once (Srinivas, Oct 26 feedback,
 * item 2): the abbreviated name when there is one, with the full title on
 * hover and in the pop-up.
 *
 * The monthly calendar (T013, FR-1.3) is a separate screen at
 * /roadmap/calendar, reached through RoadmapViewSwitch.
 *
 * v0.16.0 (T086, DL-22): "AI summary of what's in view" beside the filters
 * covers the regulations in the timeline: the filters and the view window.
 *
 * Filters (T012) use the shared RegulationFilterBar + utils/regulationFilters
 * (reused by the Dashboard, T019) and live in the URL query string.
 */


// v0.14.0 (task 6): one width for the header and every row, so the years line up.
const NAME_COLUMN = 'w-44 sm:w-60 lg:w-80 flex-none';

function displayName(reg) {
  return (reg.abbreviatedTitle || '').trim() || reg.title;
}

function RoadmapRow({ reg, years, todayPosition, open, onHover, onLeave, onToggle, onClose, buLabelByCode, onEdit, onEditFromPopover, onSummary, onDocumentRemoved, relatedText, depth = 0 }) {
  const name = displayName(reg);
  const isOpen = open?.id === reg.id;
  const popoverId = `roadmap-pop-${reg.id}`;
  const dateLabelSide = reg.position > 85 ? 'right-full mr-1' : 'left-full ml-1';

  // Shared by the name and the marker: both open the same pop-up.
  const triggerProps = {
    'aria-haspopup': 'dialog',
    'aria-expanded': isOpen,
    'aria-controls': isOpen ? popoverId : undefined,
    onMouseEnter: (e) => onHover(e.currentTarget),
    onMouseLeave: onLeave,
    onClick: (e) => onToggle(e.currentTarget),
    onKeyDown: (e) => {
      if (e.key === 'Escape' && isOpen) onClose({ restoreFocus: false });
    },
  };

  return (
    <li className="flex items-stretch border-t border-border-default dark:border-border-dark">
      <div className={`${NAME_COLUMN} px-3 py-2.5 border-r border-border-default dark:border-border-dark`}>
        {/* v0.15.0 (v0.14.0 test note 6): a version placed under its original is indented. */}
        <div className="flex items-start gap-1.5" style={depth ? { paddingLeft: `${depth}rem` } : undefined}>
          {depth > 0 && (
            <span aria-hidden="true" className="flex-none mt-0.5 text-text-tertiary dark:text-slate-400">↳</span>
          )}
          <span className="flex-none mt-0.5 empty:hidden">
            <CountryFlag country={reg.countries || []} labelled />
          </span>
          <button
            type="button"
            {...triggerProps}
            aria-label={`${reg.title}: details and documents`}
            className="flex-1 min-w-0 text-left text-body font-semibold text-text-primary dark:text-white break-words [overflow-wrap:anywhere] rounded hover:text-brand-teal dark:hover:text-teal-300 hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            {name}
          </button>
          {/* T029: the AI summary of this regulation (same summary as on the Dashboard). */}
          <AiSummaryButton reg={reg} onOpen={onSummary} />
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${reg.title}`}
              className="flex-none text-xs px-1.5 py-0.5 rounded border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
            >
              Edit
            </button>
          )}
        </div>
        {/* v0.14.0 (task 4b): a new version, placed below the earlier one. */}
        {relatedText && <p className="mt-0.5 text-xs italic text-text-secondary dark:text-slate-300">{relatedText}</p>}
      </div>

      <div className="relative flex-1 min-h-[3.25rem]">
        {Array.from({ length: years }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-border-default dark:bg-border-dark"
            style={{ left: `${(i * 100) / years}%` }}
          />
        ))}

        {todayPosition !== null && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 w-px border-l border-dashed border-brand-teal/60 dark:border-teal-300/60"
            style={{ left: `${todayPosition}%` }}
          />
        )}

        <div className="absolute top-1/2 -translate-y-1/2" style={{ left: `${reg.position}%` }}>
          <div className="relative -translate-x-1/2">
            <button
              type="button"
              {...triggerProps}
              aria-label={`${reg.title}, due ${formatDueDate(reg.due)}: details and documents`}
              className="relative flex items-center justify-center w-6 h-6 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-surface-card-dark"
            >
              <span
                aria-hidden="true"
                className={`w-3.5 h-3.5 rounded-full bg-brand-teal dark:bg-teal-400 ring-2 ring-surface-card dark:ring-surface-card-dark ${isOpen ? 'scale-125' : ''}`}
              />
              <span
                aria-hidden="true"
                className={`absolute top-1/2 -translate-y-1/2 ${dateLabelSide} whitespace-nowrap text-[11px] text-text-secondary dark:text-slate-400`}
              >
                {formatMonthYear(reg.due)}
              </span>
            </button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div id={popoverId}>
          <RegulationPopover
            reg={reg}
            anchor={open.anchor}
            pinned={open.pinned}
            buLabelByCode={buLabelByCode}
            onClose={onClose}
            onEdit={onEditFromPopover}
            onDocumentRemoved={onDocumentRemoved}
            relatedText={relatedText}
            onPointerEnter={() => onHover(open.anchor)}
            onPointerLeave={onLeave}
          />
        </div>
      )}
    </li>
  );
}

export default function RegulationRoadmap() {
  const { idToken, claims } = useAuth();
  const canEdit = claims?.role === 'admin' || claims?.role === 'sme';
  const thisYear = new Date().getFullYear();

  const [regulations, setRegulations] = useState([]);
  const [businessUnits, setBusinessUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // The open pop-up: { id, anchor (the name or marker that opened it), pinned }.
  // v0.14.0 (task 7): shared rules, with the 400 ms hover delay.
  const { open, hoverOpen, hoverLeave, toggleOpen, closePopover } = useHoverPopover();
  const [editing, setEditing] = useState(null);
  const [summaryFor, setSummaryFor] = useState(null); // T029: the regulation whose AI summary is open
  const [viewSummary, setViewSummary] = useState(null); // v0.16.0 (T086): { count, filters } while open
  // Bumping this re-runs the load effect after an edit or removal.
  const [reloadKey, setReloadKey] = useState(0);

  const [searchParams, setSearchParams] = useSearchParams();
  // No Status filter on the Roadmap (DL-8): ignore any status= in the URL.
  const filters = useMemo(() => ({ ...filtersFromSearchParams(searchParams), status: [] }), [searchParams]);
  const setFilters = useCallback(
    (next, { replace = false } = {}) =>
      setSearchParams((prev) => writeFiltersToSearchParams(next, prev), { replace }),
    [setSearchParams]
  );

  // v0.13.0 (task 5): the window lives in the URL too (?years=6&from=2025), so
  // it is saved with the filters and the Roadmap reopens as it was left.
  const { years, startYear } = windowFromParams(searchParams, thisYear);
  const setWindow = (patch) =>
    setSearchParams((prev) => writeWindow(prev, { ...windowFromParams(prev, thisYear), ...patch }, thisYear), {
      replace: true,
    });
  const setYears = (n) => setWindow({ years: n });
  const setStartYear = (y) => setWindow({ startYear: y });
  useSavedRoadmapView(idToken, 'timeline', searchParams, setSearchParams);

  // v0.14.0 (task 2): sort by regulation name; 'due' is the default.
  const sort = sortFromParams(searchParams);
  const sortName = sortLabel(sort);
  const cycleSort = () => setSearchParams((prev) => writeSort(prev, nextSort(sortFromParams(prev))), { replace: true });

  // State is only set inside the promise callbacks (never synchronously in
  // the effect body), which is what react-hooks/set-state-in-effect requires.
  useEffect(() => {
    if (!idToken) return undefined;
    let cancelled = false;
    Promise.all([fetchRegulations(idToken), fetchBusinessUnits(idToken)])
      .then(([regList, buList]) => {
        if (cancelled) return;
        setRegulations(regList);
        setBusinessUnits(buList);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof RegulationApiError ? err.message : 'Failed to load the Roadmap.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idToken, reloadKey]);

  const buLabelByCode = useMemo(
    () => unitLabelMap(businessUnits),
    [businessUnits]
  );

  const onRoadmap = useMemo(
    () => regulations.filter((r) => r.addToRoadmapDashboard === true && !r.hidden),
    [regulations]
  );

  // Options come from everything on the Roadmap (not the filtered subset),
  // so picking one Domain never hides the other Domain choices.
  const filterOptions = useMemo(
    () => ({
      domain: distinctOptions(onRoadmap, 'domain'),
      bu: businessUnitOptions(onRoadmap, businessUnits),
      // v0.13.0: lists; State has its own filter
      country: distinctOptions(onRoadmap, 'countries'),
      region: distinctOptions(onRoadmap, 'regions'),
      state: distinctOptions(onRoadmap, 'states'),
    }),
    [onRoadmap, businessUnits]
  );

  const filtered = useMemo(() => applyFilters(onRoadmap, filters), [onRoadmap, filters]);
  const regsById = useMemo(() => regulationsById(regulations), [regulations]);
  const filtersActive = countActiveFilters(filters) > 0;

  const { visible: byDueDate, earlier, later, undated } = useMemo(
    () => partitionByWindow(filtered, startYear, years),
    [filtered, startYear, years]
  );
  const visible = useMemo(() => sortRoadmapRows(byDueDate, sort, displayName), [byDueDate, sort]);
  // v0.15.0: indent versions only in the due-date order, where they sit under their original.
  const depths = useMemo(() => (sort === 'due' ? relatedDepths(visible) : null), [visible, sort]);

  const todayPosition = positionInWindow(new Date(), startYear, years);
  const endYear = startYear + years - 1;
  const yearColumns = Array.from({ length: years }, (_, i) => startYear + i);

  // Hover, leave and click rules for the pop-up: utils/useHoverPopover.js.
  const outsideParts = [];
  if (earlier > 0) outsideParts.push(`${earlier} due before ${startYear}`);
  if (later > 0) outsideParts.push(`${later} due after ${endYear}`);
  if (undated > 0) outsideParts.push(`${undated} without a valid due date`);

  return (
    <div className="space-y-4 max-w-6xl">
      <RoadmapViewSwitch />

      <section
        aria-label="Roadmap view controls"
        className="bg-surface-card dark:bg-surface-card-dark border border-border-default dark:border-border-dark rounded-lg px-5 py-4 flex flex-wrap items-center gap-x-6 gap-y-3"
      >
        <div className="flex items-center gap-3">
          <span id="view-window-label" className="text-label uppercase text-text-tertiary dark:text-slate-300">
            View window
          </span>
          <div className="flex items-center gap-1.5" role="group" aria-labelledby="view-window-label">
            {WINDOW_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={years === n}
                onClick={() => setYears(n)}
                className={[
                  'text-xs px-3 py-1.5 rounded-full border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal',
                  years === n
                    ? 'bg-brand-teal text-white border-brand-teal'
                    : 'bg-surface-card dark:bg-surface-card-dark border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300',
                ].join(' ')}
              >
                {n} yrs
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStartYear(startYear - 1)}
            aria-label="Show one year earlier"
            className="text-xs px-2.5 py-1.5 rounded-md border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            &larr; Earlier
          </button>
          <span className="text-body font-medium text-text-primary dark:text-white px-2 whitespace-nowrap">
            {startYear}&ndash;{endYear}
          </span>
          <button
            type="button"
            onClick={() => setStartYear(startYear + 1)}
            aria-label="Show one year later"
            className="text-xs px-2.5 py-1.5 rounded-md border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            Later &rarr;
          </button>
          {startYear !== thisYear && (
            <button
              type="button"
              onClick={() => setStartYear(thisYear)}
              className="text-xs px-2.5 py-1.5 text-brand-teal dark:text-teal-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal rounded-md"
            >
              Back to {thisYear}
            </button>
          )}
        </div>

      </section>

      {!loading && !loadError && onRoadmap.length > 0 && (
        <RegulationFilterBar
          filters={filters}
          onChange={setFilters}
          options={filterOptions}
          showStatus={false}
          resultLabel={
            filtersActive
              ? `${filtered.length} of ${onRoadmap.length} match · ${visible.length} in ${startYear}–${endYear}`
              : `${visible.length} of ${onRoadmap.length} on Roadmap in ${startYear}–${endYear}`
          }
          action={
            <AiSummaryButton
              text={VIEW_SUMMARY_TEXT}
              disabled={visible.length === 0}
              onClick={() => {
                closePopover();
                setViewSummary({ count: visible.length, filters: roadmapViewFilters(filters, startYear, years) });
              }}
            />
          }
        />
      )}

      <section className="bg-surface-card dark:bg-surface-card-dark border border-border-default dark:border-border-dark rounded-lg">
        <h2 className="sr-only">Regulation timeline, {startYear} to {endYear}</h2>

        {loading && <p className="p-5 text-body text-text-secondary dark:text-slate-400">Loading...</p>}
        {loadError && (
          <div className="p-5">
            <ErrorBanner message={loadError} />
          </div>
        )}

        {!loading && !loadError && onRoadmap.length === 0 && (
          <p className="p-10 text-center text-body text-text-tertiary dark:text-slate-400">
            No regulations are on the Roadmap yet. A regulation appears here when it is saved with
            &ldquo;Add to Roadmap and Dashboard&rdquo; set to Yes.
          </p>
        )}

        {!loading && !loadError && onRoadmap.length > 0 && (
          <div className="overflow-x-auto lg:overflow-visible">
            <div className="min-w-[640px]">
              <div className="flex items-stretch">
                <div className={`${NAME_COLUMN} px-1.5 py-1.5 border-r border-border-default dark:border-border-dark`}>
                  {/* v0.14.0 (task 2): sort by regulation (due date -> A to Z -> Z to A). */}
                  <button
                    type="button"
                    onClick={cycleSort}
                    aria-label={`Regulation, sorted ${sortName}. Sort ${sortLabel(nextSort(sort))}.`}
                    className="w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded text-left text-label uppercase text-text-tertiary dark:text-slate-300 hover:text-brand-teal dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
                  >
                    <span>Regulation</span>
                    <span
                      aria-hidden="true"
                      className={`normal-case text-xs font-medium ${sort === 'due' ? 'text-text-tertiary dark:text-slate-400' : 'text-brand-teal dark:text-teal-300'}`}
                    >
                      {sort === 'az' ? 'A–Z ▲' : sort === 'za' ? 'Z–A ▼' : 'by due date'}
                    </span>
                  </button>
                </div>
                <div className="relative flex-1 flex" aria-hidden="true">
                  {yearColumns.map((yr) => (
                    <div
                      key={yr}
                      className="flex-1 py-3 text-center text-body font-semibold text-text-primary dark:text-white border-l border-border-default dark:border-border-dark first:border-l-0"
                    >
                      {yr}
                    </div>
                  ))}
                </div>
              </div>

              {visible.length === 0 ? (
                <p className="px-5 py-8 text-center text-body text-text-tertiary dark:text-slate-400 border-t border-border-default dark:border-border-dark">
                  {filtersActive && filtered.length === 0
                    ? 'No Roadmap regulations match these filters.'
                    : `No ${filtersActive ? 'matching ' : ''}Roadmap regulations are due between ${startYear} and ${endYear}.`}
                </p>
              ) : (
                <ul role="list" aria-label={`Regulations due ${startYear} to ${endYear}, ${sortName}`}>
                  {visible.map((reg) => (
                    <RoadmapRow
                      key={reg.id}
                      reg={reg}
                      years={years}
                      todayPosition={todayPosition}
                      buLabelByCode={buLabelByCode}
                      open={open}
                      onHover={(anchor) => hoverOpen(reg.id, anchor)}
                      onLeave={hoverLeave}
                      onToggle={(anchor) => toggleOpen(reg.id, anchor)}
                      onClose={closePopover}
                      onSummary={() => {
                        closePopover();
                        setSummaryFor(reg);
                      }}
                      onEdit={canEdit ? () => setEditing(reg) : undefined}
                      onDocumentRemoved={canEdit ? () => setReloadKey((k) => k + 1) : undefined}
                      relatedText={relatedLine(reg, regsById)}
                      depth={depths?.get(reg.id) || 0}
                      onEditFromPopover={
                        canEdit
                          ? () => {
                              // Focus the regulation first: the edit panel returns
                              // focus to whatever was focused when it opened.
                              open?.anchor?.focus();
                              closePopover();
                              setEditing(reg);
                            }
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {!loading && !loadError && onRoadmap.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3 border-t border-border-default dark:border-border-dark text-xs text-text-secondary dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-brand-teal dark:bg-teal-400" />
              Due date
            </span>
            {todayPosition !== null && (
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-3 border-l border-dashed border-brand-teal dark:border-teal-300" />
                Today
              </span>
            )}
            <span>Hover over or select a regulation&rsquo;s name or marker for its details and documents, or select AI beside its name for an AI summary.</span>
            {outsideParts.length > 0 && (
              <span className="sm:ml-auto">Not in this window: {outsideParts.join(' · ')}</span>
            )}
          </div>
        )}
      </section>

      {summaryFor && <AiSummaryDialog regulation={summaryFor} onClose={() => setSummaryFor(null)} />}

      {viewSummary && (
        <InsightSummaryDialog page="Roadmap" {...viewSummary} labelByCode={buLabelByCode} onClose={() => setViewSummary(null)} />
      )}

      {editing && (
        <RegulationEditPanel
          regulation={editing}
          businessUnits={businessUnits}
          regulations={regulations}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
