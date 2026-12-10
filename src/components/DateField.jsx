/**
 * DateField - a date that can be typed as MM/DD/YYYY or picked from a
 * calendar (v0.13.0, task 3; November feedback 16c, 25c; T033 check 10; the
 * Dec 2 "can't save" report). Replaces <input type="date">, whose browser
 * check could stop a save without saying why.
 *
 * Used for the Add Regulation due date, the Roadmap Edit panel and the
 * From / To due-date filters on the Roadmap, Dashboard and Insights.
 *
 * Props:
 *   id, value (ISO "YYYY-MM-DD" or ""), onChange(iso)  - called with a valid
 *     date or "" (blank, or not a valid date yet)
 *   onValidityChange(ok)  - optional; false while the typed text is partial
 *     or invalid, so a form can stop the save and show the message
 *   showError             - the form tried to save: show the message now
 *   required, min, max (ISO), className, describedBy
 *
 * The message ("Enter the date as MM/DD/YYYY") shows next to the field once
 * the person leaves it, or when the form asks; it is tied to the field with
 * aria-describedby and aria-invalid, and announced. The calendar button
 * opens the browser's own date picker on a hidden date input; picking a day
 * fills the typed box.
 *
 * v0.14.0 (task 10; Business Owner, Dec 9): the date moves on by itself as
 * it is typed (formatAsTyped): "12182026" shows as 12/18/2026. Backspace
 * steps back across a slash; pasting 12/18/2026 or 2026-12-18 still works.
 */
import { useId, useRef, useState } from 'react';
import { dateProblem, formatAsTyped, isoToTyped, parseTyped } from '../utils/dateInput';

export const DATE_INPUT_CLASS =
  'w-full text-body bg-white dark:bg-surface-muted-dark border rounded-md pl-3 pr-10 py-2 text-text-primary dark:text-white placeholder:text-text-tertiary dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent';

export default function DateField({
  id,
  value,
  onChange,
  onValidityChange,
  showError = false,
  required = false,
  min,
  max,
  describedBy,
  className = '',
  inputClassName = DATE_INPUT_CLASS,
}) {
  const hintId = useId();
  const errorId = useId();
  const pickerRef = useRef(null);
  const [text, setText] = useState(() => isoToTyped(value));
  const [touched, setTouched] = useState(false);

  // A new value from outside (form reset, Clear filter) replaces the text,
  // unless the text already means that date (adjusting state during render,
  // as React recommends, rather than in an effect).
  const [seenValue, setSeenValue] = useState(value);
  if (value !== seenValue) {
    setSeenValue(value);
    const typed = parseTyped(text).iso; // undefined while the text is partial
    // Partial text stays while the value is blank (that blank came from it).
    if (value ? typed !== value : typed) {
      setText(isoToTyped(value));
      setTouched(false);
    }
  }

  const problem = dateProblem(text, { required, min, max });
  const shown = (touched || showError) && problem;

  const update = (next) => {
    setText(next);
    const { iso } = parseTyped(next);
    const ok = !dateProblem(next, { min, max });
    onChange(ok && iso ? iso : '');
    onValidityChange?.(ok);
  };

  const openPicker = () => {
    const picker = pickerRef.current;
    if (!picker) return;
    picker.value = value || '';
    try {
      picker.showPicker();
    } catch {
      picker.focus();
      picker.click();
    }
  };

  return (
    <div className={className}>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="MM/DD/YYYY"
          value={text}
          maxLength={10}
          onChange={(e) => update(formatAsTyped(e.target.value.replace(/[^\d/.-]/g, ''), text))}
          onBlur={() => setTouched(true)}
          aria-required={required || undefined}
          aria-invalid={shown ? true : undefined}
          aria-describedby={[describedBy, hintId, shown ? errorId : null].filter(Boolean).join(' ')}
          className={`${inputClassName} ${
            shown ? 'border-status-action dark:border-red-400' : 'border-border-default dark:border-border-dark'
          }`}
        />
        <span id={hintId} className="sr-only">
          Format MM/DD/YYYY, for example 12/31/2027.
        </span>
        <button
          type="button"
          onClick={openPicker}
          aria-label="Choose a date from the calendar"
          className="absolute inset-y-0 right-0 px-2.5 rounded-r-md text-text-secondary dark:text-slate-300 hover:text-brand-teal dark:hover:text-teal-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="3" y="4.5" width="14" height="12.5" rx="1.5" />
            <path d="M3 8.5h14M7 2.5v4M13 2.5v4" strokeLinecap="round" />
          </svg>
        </button>
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          min={min || undefined}
          max={max || undefined}
          onChange={(e) => {
            update(isoToTyped(e.target.value));
            setTouched(true);
          }}
          className="absolute right-0 bottom-0 w-px h-px opacity-0 pointer-events-none dark:[color-scheme:dark]"
        />
      </div>
      <p id={errorId} role="alert" className={`text-xs text-status-action-text dark:text-red-300 ${shown ? 'mt-1' : ''}`}>
        {shown ? problem : ''}
      </p>
    </div>
  );
}
