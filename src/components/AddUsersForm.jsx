import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchBusinessUnits } from '../api/businessUnitsApi';
import { createUser, UserApiError } from '../api/usersApi';
import { scopeErrors, scopePayload } from '../utils/personScope';
import ErrorBanner from './ErrorBanner';
import PersonScopeFields from './PersonScopeFields';

// v0.15.0 (T085, DL-24): "All Business Units" for a User; an SME's domains.
const EMPTY_SCOPE = { role: 'user', allUnits: false, unitIds: [], allDomains: true, domains: [] };

export default function AddUsersForm({ onUserAdded, domainOptions }) {
  const { idToken, claims } = useAuth();

  const [businessUnits, setBusinessUnits] = useState([]);
  const [buLoadError, setBuLoadError] = useState(null);

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState(EMPTY_SCOPE);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const canConfigure = claims?.role === 'admin' || claims?.role === 'sme';

  useEffect(() => {
    if (!idToken) return;
    fetchBusinessUnits(idToken)
      .then(setBusinessUnits)
      .catch(() => setBuLoadError('Failed to load Business Units for assignment.'));
  }, [idToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);

    const problems = scopeErrors(scope);
    if (problems.length) {
      setSubmitError(problems.join(' '));
      return;
    }

    setSubmitting(true);
    try {
      const result = await createUser(idToken, {
        email: email.trim(),
        displayName: displayName.trim(),
        title: title.trim(),
        notes: notes.trim(),
        ...scopePayload(scope),
      });
      setSuccessMessage(`Invitation email sent to ${email.trim()}. It has a “Set my password” button that works for 1 hour; after that they can use “Forgot password?” on the sign-in page.`);
      setEmail('');
      setDisplayName('');
      setTitle('');
      setScope(EMPTY_SCOPE);
      setNotes('');
      onUserAdded?.(result);
    } catch (err) {
      setSubmitError(err instanceof UserApiError ? err.message : 'Failed to create user.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canConfigure) {
    return (
      <p className="text-body text-text-tertiary dark:text-slate-300">
        Only Admin or SME accounts can add users.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
      <div>
        <label htmlFor="user_email" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Email
        </label>
        <input
          id="user_email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="name@company.com"
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="user_display_name" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Name
        </label>
        <input
          id="user_display_name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
          placeholder="Jane Doe"
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="user_title" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Title <span className="normal-case text-text-tertiary dark:text-slate-300">(optional)</span>
        </label>
        <input
          id="user_title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Compliance Analyst"
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <PersonScopeFields
        form={scope}
        onChange={(patch) => setScope((prev) => ({ ...prev, ...patch }))}
        businessUnits={businessUnits}
        buLoadError={buLoadError}
        domainOptions={domainOptions}
      />

      <div>
        <label htmlFor="user_notes" className="block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1">
          Notes <span className="normal-case text-text-tertiary dark:text-slate-300">(optional)</span>
        </label>
        <textarea
          id="user_notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Enter any notes"
          className="border border-border-default dark:border-border-dark dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="bg-brand-teal text-white rounded-md px-4 py-2 text-body font-medium disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:ring-offset-2"
      >
        {submitting ? 'Creating...' : 'Add User'}
      </button>

      <ErrorBanner message={submitError} />
      {successMessage && (
        <div role="status" className="bg-status-compliant-bg border-status-compliant-border text-green-700 border rounded-md px-3 py-2 text-body">
          {successMessage}
        </div>
      )}
    </form>
  );
}