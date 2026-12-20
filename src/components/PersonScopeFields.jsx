/**
 * PersonScopeFields - v0.15.0 (T071, T085; DL-24): Role, Business Units and,
 * for an SME, Domains. Shared by Add User and Edit person.
 *
 * - Admin/SME: every Business Unit, fixed (DL-2).
 * - User: "All Business Units" (also covers units added later) or one or more.
 * - SME: "All domains" or one or more. Domains decide which emails the SME
 *   gets, never what they can edit (brief R1).
 *
 * form: { role, allUnits, unitIds, allDomains, domains }; onChange(patch).
 * domainOptions: the domain list plus domains in use (personScope.domainChoices).
 * roleLockedReason: when set, the role can't be changed and this says why
 * (nobody changes their own role, brief R7).
 */
import { useId } from 'react';
import ErrorBanner from './ErrorBanner';
import OptionCombobox from './OptionCombobox';
import { DOMAIN_OPTIONS } from '../constants/domains';
import { ROLE_OPTIONS } from '../utils/personScope';

const labelClass = 'block text-label uppercase text-text-tertiary dark:text-slate-300 mb-1';
const inputClass =
  'border border-border-default dark:border-border-dark bg-white dark:bg-surface-muted-dark dark:text-white rounded-md px-3 py-2 text-body w-full focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent disabled:opacity-60';
const checkClass = 'rounded border-border-default dark:border-border-dark focus:ring-2 focus:ring-brand-teal';

export default function PersonScopeFields({ form, onChange, businessUnits, buLoadError, roleLockedReason, domainOptions = DOMAIN_OPTIONS }) {
  const roleId = useId();
  const roleHintId = useId();
  const unitsLabelId = useId();
  const domainsLabelId = useId();
  const domainsHintId = useId();
  const domainsInputId = useId();

  const isUser = form.role === 'user';
  const isSme = form.role === 'sme';

  const toggleUnit = (code) =>
    onChange({
      unitIds: form.unitIds.includes(code) ? form.unitIds.filter((c) => c !== code) : [...form.unitIds, code],
    });

  return (
    <>
      <div>
        <label htmlFor={roleId} className={labelClass}>Role</label>
        <select
          id={roleId}
          value={form.role}
          onChange={(e) => onChange({ role: e.target.value })}
          disabled={Boolean(roleLockedReason)}
          aria-describedby={roleLockedReason ? roleHintId : undefined}
          className={inputClass}
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        {roleLockedReason && (
          <p id={roleHintId} className="mt-1 text-xs text-text-secondary dark:text-slate-300">{roleLockedReason}</p>
        )}
      </div>

      <div>
        <span id={unitsLabelId} className={labelClass}>Business Units</span>
        {!isUser ? (
          <p className="text-body text-text-secondary dark:text-slate-300">
            All Business Units, including any added later (fixed for Admin and SME).
          </p>
        ) : (
          <div role="group" aria-labelledby={unitsLabelId} className="space-y-1.5">
            <label className="flex items-center gap-2 text-body text-text-primary dark:text-white font-medium">
              <input
                type="checkbox"
                checked={form.allUnits}
                onChange={(e) => onChange({ allUnits: e.target.checked })}
                className={checkClass}
              />
              All Business Units
              <span className="font-normal text-xs text-text-secondary dark:text-slate-300">(including any added later)</span>
            </label>
            {!form.allUnits && (
              <div className="pl-6 space-y-1.5">
                <ErrorBanner message={buLoadError} />
                {businessUnits.length === 0 && !buLoadError && (
                  <p className="text-body text-text-tertiary dark:text-slate-300">Loading Business Units...</p>
                )}
                {businessUnits.map((bu) => (
                  <label key={bu.code} className="flex items-center gap-2 text-body text-text-primary dark:text-white">
                    <input
                      type="checkbox"
                      checked={form.unitIds.includes(bu.code)}
                      onChange={() => toggleUnit(bu.code)}
                      className={checkClass}
                    />
                    <span className="cfr text-brand-teal dark:text-teal-300">{bu.code}</span>
                    <span className="text-text-secondary dark:text-slate-300">{bu.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isSme && (
        <div role="group" aria-labelledby={domainsLabelId} aria-describedby={domainsHintId}>
          <span id={domainsLabelId} className={labelClass}>Domains</span>
          <p id={domainsHintId} className="mb-2 text-xs text-text-secondary dark:text-slate-300">
            Which regulations this SME gets emails about. An SME can still view and edit every regulation.
          </p>
          <label className="flex items-center gap-2 text-body text-text-primary dark:text-white font-medium mb-2">
            <input
              type="checkbox"
              checked={form.allDomains}
              onChange={(e) => onChange({ allDomains: e.target.checked })}
              className={checkClass}
            />
            All domains
          </label>
          {!form.allDomains && (
            <div className="pl-6">
              <label htmlFor={domainsInputId} className="sr-only">Domains for this SME</label>
              <OptionCombobox
                id={domainsInputId}
                multiple
                value={form.domains}
                onChange={(domains) => onChange({ domains })}
                choices={domainOptions}
                noun="domain"
                nounPlural="domains"
                otherPlaceholder="Name the domain"
                describedBy={domainsHintId}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
