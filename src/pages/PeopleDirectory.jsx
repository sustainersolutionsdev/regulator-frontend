import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchUsers, resendInvitation, UserApiError } from '../api/usersApi';
import { fetchBusinessUnits } from '../api/businessUnitsApi';
import { fetchRegulations } from '../api/regulationsApi';
import { DOMAIN_OPTIONS } from '../constants/domains';
import ErrorBanner from '../components/ErrorBanner';
import AddUsersForm from '../components/AddUsersForm';
import EditPersonDialog from '../components/EditPersonDialog';
import { applyPayload, domainChoices, domainLabels, unitLabels } from '../utils/personScope';

const ROLE_CONFIG = {
  admin: { label: 'Admin', bg: 'bg-brand-teal/10 dark:bg-brand-teal/20', text: 'text-brand-teal dark:text-teal-300', border: 'border-brand-teal/30', dot: 'bg-brand-teal' },
  sme:   { label: 'SME',   bg: 'bg-violet-50 dark:bg-violet-900/20',     text: 'text-violet-700 dark:text-violet-300', border: 'border-violet-200 dark:border-violet-700', dot: 'bg-violet-500' },
  user:  { label: 'User',  bg: 'bg-surface-muted dark:bg-slate-800',     text: 'text-text-secondary dark:text-slate-300', border: 'border-border-default dark:border-border-dark', dot: 'bg-slate-400' },
};

const ROLE_FILTERS = ['All Roles', 'admin', 'sme', 'user'];
const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Name A-Z' },
  { value: 'name-desc', label: 'Name Z-A' },
  { value: 'role', label: 'Role' },
];

function RoleBadge({ role }) {
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.user;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border text-xs px-2 py-0.5 font-medium ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

function initialsFor(name, email) {
  const source = (name || email || '').trim();
  if (!source) return '?';
  const parts = source.split(' ').filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

/**
 * Resend invitation (T061, approved Oct 26): Admin/SME send a fresh welcome
 * email with a new "Set my password" link (valid 1 hour) to someone who
 * missed it or let it expire.
 */
function ResendInvitation({ user, idToken }) {
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  const [error, setError] = useState(null);

  const send = async () => {
    if (state === 'sending') return;
    setState('sending');
    setError(null);
    try {
      await resendInvitation(idToken, user.id);
      setState('sent');
    } catch (err) {
      setError(err instanceof UserApiError ? err.message : 'Failed to send the invitation.');
      setState('error');
    }
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={send}
        aria-disabled={state === 'sending' || undefined}
        aria-label={`Resend invitation to ${user.displayName || user.email}`}
        className="text-xs px-2 py-0.5 rounded border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
      >
        {state === 'sending' ? 'Sending…' : 'Resend invitation'}
      </button>
      <p role="status" className="mt-1 text-xs text-green-700 dark:text-green-400">
        {state === 'sent' ? `Invitation sent to ${user.email}.` : ''}
      </p>
      <ErrorBanner message={error} />
    </div>
  );
}

const chipClass =
  'text-[10px] px-1.5 py-0.5 rounded bg-surface-muted dark:bg-slate-800 text-text-secondary dark:text-slate-300 border border-border-default dark:border-border-dark';

function UserCard({ user, buLabelByCode, canConfigure, idToken, onEdit }) {
  // v0.15.0 (T085): "All Business Units" instead of a list, and an SME's domains.
  const buLabels = unitLabels(user, buLabelByCode);
  const domains = domainLabels(user);
  const name = user.displayName || user.email;

  return (
    <article className="flex flex-col bg-surface-card dark:bg-surface-card-dark border border-border-default dark:border-border-dark rounded-lg p-4">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-brand-navy dark:bg-slate-700 flex items-center justify-center text-white text-sm font-bold flex-shrink-0" aria-hidden="true">
          {initialsFor(user.displayName, user.email)}
        </div>
        <div className="min-w-0 pt-0.5">
          <div className="text-sm font-semibold text-text-primary dark:text-white truncate leading-tight">
            {user.displayName || user.email}
          </div>
          <a href={`mailto:${user.email}`} className="text-xs text-text-secondary dark:text-slate-400 hover:text-brand-teal dark:hover:text-teal-300 truncate block mt-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-teal rounded-sm">
            {user.email}
          </a>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between gap-2">
        <RoleBadge role={user.role} />
        {canConfigure && (
          <button
            type="button"
            onClick={() => onEdit(user)}
            aria-label={`Edit ${name}: role, Business Units${user.role === 'sme' ? ' and domains' : ''}`}
            className="text-xs px-2 py-0.5 rounded border border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal dark:hover:border-teal-300 dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
          >
            Edit
          </button>
        )}
      </div>

      <div className="mt-auto pt-2 border-t border-border-default dark:border-border-dark space-y-1.5">
        <div className="flex flex-wrap gap-1" aria-label={`Business Units: ${buLabels.join(', ') || 'none'}`} role="group">
          {buLabels.length === 0 ? (
            <span className="text-[11px] text-text-secondary dark:text-slate-400">No Business Unit assigned</span>
          ) : (
            buLabels.map((label, i) => (
              <span key={i} className={chipClass}>{label}</span>
            ))
          )}
        </div>
        {domains.length > 0 && (
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Email domains: ${domains.join(', ')}`}>
            <span className="text-[10px] uppercase tracking-wide text-text-tertiary dark:text-slate-400 mr-0.5" aria-hidden="true">Domains</span>
            {domains.map((label) => (
              <span key={label} className={`${chipClass} border-violet-200 dark:border-violet-700`}>{label}</span>
            ))}
          </div>
        )}
      </div>
      {canConfigure && <ResendInvitation user={user} idToken={idToken} />}
    </article>
  );
}

export default function PeopleDirectory() {
  const { idToken, claims, user: me } = useAuth();

  const [users, setUsers] = useState([]);
  const [businessUnits, setBusinessUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  // Bumping this re-runs the load effect (e.g. after a user is added).
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All Roles');
  const [sort, setSort] = useState('name-asc');
  const [editing, setEditing] = useState(null); // the person in the Edit dialog
  const [savedMessage, setSavedMessage] = useState('');
  const [regDomains, setRegDomains] = useState([]); // domains in use on regulations, for the SME picker

  const canConfigure = claims?.role === 'admin' || claims?.role === 'sme';

  // State is only set inside the promise callbacks, never synchronously in
  // the effect body (react-hooks/set-state-in-effect).
  useEffect(() => {
    if (!idToken) return undefined;
    let cancelled = false;
    Promise.all([fetchUsers(idToken), fetchBusinessUnits(idToken)])
      .then(([userList, buList]) => {
        if (cancelled) return;
        setUsers(userList);
        setBusinessUnits(buList);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof UserApiError ? err.message : 'Failed to load the directory.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idToken, reloadKey]);

  // v0.15.0 (T071): the SME domain picker also offers domains already in use.
  // Not needed to show the page, so a failure here is silent.
  useEffect(() => {
    if (!idToken || !canConfigure) return undefined;
    let cancelled = false;
    fetchRegulations(idToken)
      .then((regs) => {
        if (!cancelled) setRegDomains((regs || []).filter((r) => !r.hidden).map((r) => r.domain));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [idToken, canConfigure]);

  const domainOptions = useMemo(
    () => domainChoices(DOMAIN_OPTIONS, [...regDomains, ...users.flatMap((u) => (u.role === 'sme' ? u.domains || [] : []))]),
    [regDomains, users]
  );

  const buLabelByCode = useMemo(
    () => Object.fromEntries(businessUnits.map((bu) => [bu.code, bu.label])),
    [businessUnits]
  );

  const filtered = useMemo(() => {
    let list = users.filter((u) => !u.hidden);

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (u) => (u.displayName || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
      );
    }

    if (roleFilter !== 'All Roles') {
      list = list.filter((u) => u.role === roleFilter);
    }

    return [...list].sort((a, b) => {
      switch (sort) {
        case 'name-asc':
          return (a.displayName || a.email).localeCompare(b.displayName || b.email);
        case 'name-desc':
          return (b.displayName || b.email).localeCompare(a.displayName || a.email);
        case 'role':
          return a.role.localeCompare(b.role);
        default:
          return 0;
      }
    });
  }, [users, query, roleFilter, sort]);

  return (
    <div className="space-y-6 max-w-5xl">
      {canConfigure && (
        <section className="bg-surface-card dark:bg-surface-card-dark border border-border-default dark:border-border-dark rounded-lg p-5">
          <h2 className="text-h3 text-brand-navy dark:text-white mb-3">Add User</h2>
          <AddUsersForm onUserAdded={() => setReloadKey((k) => k + 1)} domainOptions={domainOptions} />
        </section>
      )}

      <section className="bg-surface-card dark:bg-surface-card-dark border border-border-default dark:border-border-dark rounded-lg p-5">
        <h2 className="text-h3 text-brand-navy dark:text-white mb-4">People &amp; Directory</h2>

        <div className="flex items-center gap-3 mb-5 flex-wrap">
          <input
            type="search"
            aria-label="Search users by name or email"
            placeholder="Search name or email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-[220px] max-w-xs px-3 py-2 text-body bg-surface-page dark:bg-surface-muted-dark border border-border-default dark:border-border-dark rounded-md text-text-primary dark:text-white placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />

          <div className="flex items-center gap-1.5" role="group" aria-label="Filter by role">
            {ROLE_FILTERS.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={roleFilter === r}
                onClick={() => setRoleFilter(r)}
                className={[
                  'text-xs px-3 py-1.5 rounded-full border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal',
                  roleFilter === r
                    ? 'bg-brand-teal text-white border-brand-teal'
                    : 'bg-surface-card dark:bg-surface-card-dark border-border-default dark:border-border-dark text-text-secondary dark:text-slate-300 hover:border-brand-teal hover:text-brand-teal',
                ].join(' ')}
              >
                {r === 'All Roles' ? r : ROLE_CONFIG[r].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <label htmlFor="dir-sort" className="text-label text-text-secondary dark:text-slate-400 whitespace-nowrap">Sort by</label>
            <select
              id="dir-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs bg-surface-card dark:bg-surface-card-dark border border-border-default dark:border-border-dark rounded-md px-2 py-1.5 text-text-primary dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="text-label text-text-secondary dark:text-slate-400 whitespace-nowrap" aria-live="polite" aria-atomic="true">
            {filtered.length} {filtered.length === 1 ? 'user' : 'users'}
          </div>
        </div>

        <p role="status" className="sr-only">{savedMessage}</p>
        {savedMessage && (
          <p aria-hidden="true" className="mb-4 text-body text-green-700 dark:text-green-400">{savedMessage}</p>
        )}
        {loading && <p className="text-body text-text-secondary dark:text-slate-400">Loading...</p>}
        <ErrorBanner message={loadError} />

        {!loading && !loadError && (
          filtered.length === 0 ? (
            <p className="text-body text-text-tertiary text-center py-10">
              {query ? `No results for "${query}".` : 'No users match the selected filters.'}
            </p>
          ) : (
            <ul role="list" aria-label="User directory" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((u) => (
                <li key={u.id} className="contents">
                  <UserCard
                    user={u}
                    buLabelByCode={buLabelByCode}
                    canConfigure={canConfigure}
                    idToken={idToken}
                    onEdit={(person) => {
                      setSavedMessage('');
                      setEditing(person);
                    }}
                  />
                </li>
              ))}
            </ul>
          )
        )}
      </section>

      {editing && (
        <EditPersonDialog
          person={editing}
          isSelf={editing.id === me?.uid}
          businessUnits={businessUnits}
          buLoadError={null}
          domainOptions={domainOptions}
          idToken={idToken}
          onClose={() => setEditing(null)}
          onSaved={(updated, payload) => {
            const codes = businessUnits.map((bu) => bu.code);
            setUsers((prev) =>
              prev.map((p) => (p.id === editing.id ? { ...applyPayload(p, payload, codes), ...(updated || {}) } : p))
            );
            setSavedMessage(`Saved changes for ${editing.displayName || editing.email}.`);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
