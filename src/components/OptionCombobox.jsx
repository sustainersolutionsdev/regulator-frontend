/**
 * OptionCombobox - a list field with type-ahead and "Other" (Oct 24 meeting,
 * item 2), shared by Domain (DomainSelect), Region (RegionSelect), and from
 * v0.13.0 State (StateSelect) and Country (CountrySelect).
 *
 * - Typing narrows the list: options that start with what was typed come
 *   first ("B" -> Basel..., Batteries), then options with a later word that
 *   starts with it ("Re" also finds "Product Longevity / Repair").
 * - "Other" is offered unless `allowOther` is false. Choosing it shows "Name
 *   the <noun>"; what is typed there is what gets saved, so filters and
 *   screens show the real value, not the word "Other".
 * - Only a listed option or a named Other can be saved: free text in the
 *   search box is not a value. A value saved before the list existed opens
 *   as Other with that name filled in.
 *
 * `multiple` (v0.13.0, Region / State / Country; November feedback 16b, 19,
 * 21): `value` is a list and `onChange` gets a list. Chosen values show as
 * chips with a Remove button above the box; picking an option adds or
 * removes it and keeps the list open; Backspace in an empty box removes the
 * last chip. A named Other is added with the Add button or Enter. A saved
 * value that is not on the list stays as a chip until removed.
 *
 * Typing ignores accents, and `aliases` (multiple mode) lets an option be
 * found by other names too, e.g. Türkiye by "Turkey".
 *
 * Accessibility: WAI-ARIA 1.2 combobox with a listbox popup
 * (aria-activedescendant; Up/Down, Enter, Escape, Home/End), the list also
 * opens from the toggle button; the result count is announced, and in
 * `multiple` mode the listbox is aria-multiselectable and each add or
 * remove is announced.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { OTHER, addValue, isListed, matchOptions, removeValue } from '../utils/options';

export default function OptionCombobox(props) {
  return props.multiple ? <MultiCombobox {...props} /> : <SingleCombobox {...props} />;
}

const INPUT_CLASS =
  'border border-border-default dark:border-border-dark bg-white dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent';

function SingleCombobox({
  id,
  value,
  onChange,
  choices,
  noun,
  nounPlural,
  otherPlaceholder,
  required = false,
  className = '',
}) {
  const listId = useId();
  const otherId = useId();
  const hintId = useId();
  const inputRef = useRef(null);
  const otherRef = useRef(null);
  const focusOther = useRef(false);

  const listed = isListed(choices, value);
  const [otherPicked, setOtherPicked] = useState(Boolean(value) && !listed);
  const [query, setQuery] = useState(null); // null = not typing; show the chosen value
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const isOther = otherPicked || (Boolean(value) && !listed);
  const chosenLabel = isOther ? OTHER : value || '';
  const matches = useMemo(() => matchOptions(choices, query ?? ''), [choices, query]);
  const options = [...matches, OTHER];
  const activeIndex = Math.min(active, options.length - 1);

  const choose = (option) => {
    setQuery(null);
    setOpen(false);
    setActive(0);
    if (option === OTHER) {
      setOtherPicked(true);
      if (listed) onChange('');
      focusOther.current = true; // next: name it (focused once it is drawn)
    } else {
      setOtherPicked(false);
      onChange(choices.find((d) => d.toLowerCase() === option.toLowerCase()) || option);
    }
  };

  const closeList = () => {
    // Leaving the box: an exact name counts as choosing it; anything else
    // typed is dropped and the previous choice stays.
    if (query !== null) {
      const exact = options.find((o) => o.toLowerCase() === query.trim().toLowerCase());
      if (exact) {
        choose(exact);
        return;
      }
    }
    setQuery(null);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open) setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === 'Enter') {
      if (open) {
        e.preventDefault(); // never submit the form from the list
        choose(options[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      if (open || query !== null) {
        e.preventDefault();
        e.stopPropagation(); // don't close a surrounding panel
        setQuery(null);
        setOpen(false);
      }
    }
  };

  useEffect(() => {
    if (isOther && focusOther.current) {
      focusOther.current = false;
      otherRef.current?.focus();
    }
  });

  const optionId = (i) => `${listId}-opt-${i}`;
  const inputClass = INPUT_CLASS;

  return (
    <div className={className}>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open ? optionId(activeIndex) : undefined}
          aria-describedby={hintId}
          aria-required={required || undefined}
          autoComplete="off"
          value={query ?? chosenLabel}
          placeholder="Type to search, or pick from the list"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={(e) => e.target.select()}
          onClick={() => setOpen(true)}
          onBlur={closeList}
          onKeyDown={onKeyDown}
          className={`${inputClass} pr-9`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? `Close ${noun} list` : `Show all ${nounPlural}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setQuery(null);
            setOpen((o) => !o);
            inputRef.current?.focus();
          }}
          className="absolute inset-y-0 right-0 px-2.5 text-text-secondary dark:text-slate-300 hover:text-brand-teal dark:hover:text-teal-300"
        >
          <span aria-hidden="true">{open ? '▲' : '▼'}</span>
        </button>

        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label={nounPlural.charAt(0).toUpperCase() + nounPlural.slice(1)}
            className="absolute z-30 mt-1 w-full max-h-64 overflow-y-auto rounded-md border border-border-strong dark:border-border-dark bg-surface-card dark:bg-surface-card-dark shadow-lg py-1"
          >
            {options.map((option, i) => {
              const isActive = i === activeIndex;
              const isChosen = option === chosenLabel;
              return (
                <li
                  key={option}
                  id={optionId(i)}
                  role="option"
                  aria-selected={isChosen}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(option)}
                  onMouseMove={() => setActive(i)}
                  className={[
                    'px-3 py-1.5 text-body cursor-pointer flex items-center justify-between gap-2',
                    option === OTHER ? 'border-t border-border-default dark:border-border-dark mt-1 pt-2' : '',
                    isActive
                      ? 'bg-brand-teal text-white'
                      : 'text-text-primary dark:text-slate-200',
                  ].join(' ')}
                >
                  <span>{option === OTHER ? 'Other (not in the list)' : option}</span>
                  {isChosen && <span aria-hidden="true">✓</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p id={hintId} className="sr-only" aria-live="polite">
        {open
          ? `${matches.length} ${matches.length === 1 ? `${noun} matches` : `${nounPlural} match`}, plus Other.`
          : ''}
      </p>

      {isOther && (
        <div className="mt-2">
          <label htmlFor={otherId} className="block text-xs text-text-secondary dark:text-slate-300 mb-1">
            Name the {noun}{required ? ' *' : ''}
          </label>
          <input
            ref={otherRef}
            id={otherId}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            maxLength={80}
            aria-required={required || undefined}
            placeholder={otherPlaceholder}
            className={inputClass}
          />
        </div>
      )}
    </div>
  );
}

function MultiCombobox({
  id,
  value,
  onChange,
  choices,
  noun,
  nounPlural,
  otherPlaceholder,
  allowOther = true,
  aliases,
  renderLabel = (label) => label,
  describedBy,
  className = '',
}) {
  const listId = useId();
  const otherId = useId();
  const hintId = useId();
  const chipsId = useId();
  const inputRef = useRef(null);
  const otherRef = useRef(null);
  const focusOther = useRef(false);

  const values = useMemo(() => (Array.isArray(value) ? value : []), [value]);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [naming, setNaming] = useState(false);
  const [otherName, setOtherName] = useState('');
  const [announce, setAnnounce] = useState('');

  const chosen = (option) => values.some((v) => v.toLowerCase() === option.toLowerCase());
  const matches = useMemo(() => matchOptions(choices, query, aliases), [choices, query, aliases]);
  const options = allowOther ? [...matches, OTHER] : matches;
  const activeIndex = Math.max(0, Math.min(active, options.length - 1));
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1);

  const add = (label) => {
    const next = addValue(values, choices, label);
    if (next !== values) {
      onChange(next);
      setAnnounce(`${next[next.length - 1]} added.`);
    }
  };
  const remove = (label) => {
    onChange(removeValue(values, label));
    setAnnounce(`${label} removed.`);
  };

  const pick = (option) => {
    if (option === OTHER) {
      setNaming(true);
      setOpen(false);
      focusOther.current = true;
      return;
    }
    if (chosen(option)) remove(choices.find((c) => c.toLowerCase() === option.toLowerCase()) || option);
    else add(option);
    setQuery('');
    setActive(0);
  };

  const addOther = () => {
    const name = otherName.trim();
    if (!name) return;
    add(name);
    setOtherName('');
    setNaming(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open) setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (e.key === 'Enter') {
      if (open && options.length) {
        e.preventDefault(); // never submit the form from the list
        pick(options[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      if (open || query) {
        e.preventDefault();
        e.stopPropagation(); // don't close a surrounding panel
        setQuery('');
        setOpen(false);
      }
    } else if (e.key === 'Backspace' && !query && values.length) {
      remove(values[values.length - 1]);
    }
  };

  useEffect(() => {
    if (naming && focusOther.current) {
      focusOther.current = false;
      otherRef.current?.focus();
    }
  });

  const optionId = (i) => `${listId}-opt-${i}`;

  return (
    <div className={className}>
      {values.length > 0 && (
        <ul id={chipsId} aria-label={`Chosen ${nounPlural}`} className="flex flex-wrap gap-1.5 mb-1.5">
          {values.map((v) => (
            <li
              key={v}
              className="inline-flex items-center gap-1 rounded-full border border-brand-teal/40 dark:border-teal-400/40 bg-brand-teal/10 dark:bg-teal-400/10 pl-2.5 pr-1 py-0.5 text-sm text-text-primary dark:text-slate-100"
            >
              <span className="inline-flex items-center gap-1">{renderLabel(v)}</span>
              <button
                type="button"
                onClick={() => {
                  remove(v);
                  inputRef.current?.focus();
                }}
                aria-label={`Remove ${v}`}
                className="rounded-full w-5 h-5 inline-flex items-center justify-center text-text-secondary dark:text-slate-300 hover:bg-brand-teal hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options.length ? optionId(activeIndex) : undefined}
          aria-describedby={[describedBy, values.length ? chipsId : null, hintId].filter(Boolean).join(' ')}
          autoComplete="off"
          value={query}
          placeholder={values.length ? `Add another ${noun}` : 'Type to search, or pick from the list'}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setQuery('');
            setOpen(false);
          }}
          onKeyDown={onKeyDown}
          className={`${INPUT_CLASS} pr-9`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? `Close ${noun} list` : `Show all ${nounPlural}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setOpen((o) => !o);
            inputRef.current?.focus();
          }}
          className="absolute inset-y-0 right-0 px-2.5 text-text-secondary dark:text-slate-300 hover:text-brand-teal dark:hover:text-teal-300"
        >
          <span aria-hidden="true">{open ? '▲' : '▼'}</span>
        </button>

        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-multiselectable="true"
            aria-label={nounPlural.charAt(0).toUpperCase() + nounPlural.slice(1)}
            className="absolute z-30 mt-1 w-full max-h-64 overflow-y-auto rounded-md border border-border-strong dark:border-border-dark bg-surface-card dark:bg-surface-card-dark shadow-lg py-1"
          >
            {options.length === 0 && (
              <li role="presentation" className="px-3 py-1.5 text-body text-text-secondary dark:text-slate-300">
                No {nounPlural} match.
              </li>
            )}
            {options.map((option, i) => {
              const isActive = i === activeIndex;
              const isChosen = option !== OTHER && chosen(option);
              return (
                <li
                  key={option}
                  id={optionId(i)}
                  role="option"
                  aria-selected={isChosen}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(option)}
                  onMouseMove={() => setActive(i)}
                  className={[
                    'px-3 py-1.5 text-body cursor-pointer flex items-center justify-between gap-2',
                    option === OTHER ? 'border-t border-border-default dark:border-border-dark mt-1 pt-2' : '',
                    isActive ? 'bg-brand-teal text-white' : 'text-text-primary dark:text-slate-200',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {option === OTHER ? 'Other (not in the list)' : renderLabel(option)}
                  </span>
                  {isChosen && <span aria-hidden="true">✓</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p id={hintId} className="sr-only" aria-live="polite">
        {announce ||
          (open
            ? `${matches.length} ${matches.length === 1 ? `${noun} matches` : `${nounPlural} match`}${allowOther ? ', plus Other' : ''}. ${values.length} chosen.`
            : '')}
      </p>

      {naming && (
        <div className="mt-2">
          <label htmlFor={otherId} className="block text-xs text-text-secondary dark:text-slate-300 mb-1">
            Name the {noun}
          </label>
          <div className="flex gap-2">
            <input
              ref={otherRef}
              id={otherId}
              value={otherName}
              onChange={(e) => setOtherName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addOther();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  setNaming(false);
                  setOtherName('');
                  inputRef.current?.focus();
                }
              }}
              maxLength={80}
              placeholder={otherPlaceholder}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={addOther}
              disabled={!otherName.trim()}
              className="shrink-0 rounded-md px-3 py-2 text-body font-medium bg-brand-teal text-white hover:bg-brand-teal/90 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-teal dark:focus:ring-offset-surface-card-dark"
            >
              Add {noun}
            </button>
            <button
              type="button"
              onClick={() => {
                setNaming(false);
                setOtherName('');
                inputRef.current?.focus();
              }}
              className="shrink-0 rounded-md px-3 py-2 text-body border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-200 hover:bg-surface-muted dark:hover:bg-surface-muted-dark focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              Cancel
              <span className="sr-only"> naming the {noun}</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-text-secondary dark:text-slate-300">{Noun} names not in the list are saved as typed.</p>
        </div>
      )}
    </div>
  );
}
