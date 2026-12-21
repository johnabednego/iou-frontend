import React, { useContext, useEffect, useState } from 'react';
import Card from '../components/ui/Card';
import { AuthContext } from '../contexts/AuthContext';
import {
  getDateLimit,
  setDateLimit as setDateLimitApi,
  getIfsVoucherEditing,
  setIfsVoucherEditing as setIfsVoucherEditingApi,
  getInactivityTimeout,
  setInactivityTimeout as setInactivityTimeoutApi,
  getReminderExclusions,
  setReminderExclusions as setReminderExclusionsApi,
  getUsers
} from '../services/iouService';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export default function Settings() {
  const { user } = useContext(AuthContext);
  const [minDate, setMinDate] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // IFS Voucher editing state
  const [ifsEditingEnabled, setIfsEditingEnabled] = useState(false);
  const [ifsLoading, setIfsLoading] = useState(true);
  const [ifsSaving, setIfsSaving] = useState(false);
  const [ifsMessage, setIfsMessage] = useState('');
  const [ifsError, setIfsError] = useState('');

  // Inactivity timeout state
  const [timeoutMinutes, setTimeoutMinutes] = useState('5');
  const [timeoutIsDefault, setTimeoutIsDefault] = useState(true);
  const [timeoutLoading, setTimeoutLoading] = useState(true);
  const [timeoutSaving, setTimeoutSaving] = useState(false);
  const [timeoutMessage, setTimeoutMessage] = useState('');
  const [timeoutError, setTimeoutError] = useState('');

  // Reminder email exclusions state
  const [excludedEmails, setExcludedEmails] = useState([]);
  const [exclusionsLoading, setExclusionsLoading] = useState(true);
  const [exclusionsSaving, setExclusionsSaving] = useState(false);
  const [exclusionsMessage, setExclusionsMessage] = useState('');
  const [exclusionsError, setExclusionsError] = useState('');
  const [emailQuery, setEmailQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  const todayDate = new Date();
  todayDate.setHours(23, 59, 59, 999);

  useEffect(() => {
    loadDateLimit();
    loadIfsVoucherEditing();
    loadInactivityTimeout();
    loadReminderExclusions();
  }, []);

  async function loadDateLimit() {
    setLoading(true);
    try {
      const res = await getDateLimit();
      if (res.data?.min_date) {
        setMinDate(res.data.min_date);
        setIsDefault(res.data.is_default || false);
      }
    } catch (err) {
      console.error('Failed to load date limit', err);
      setError('Failed to load current date limit setting.');
    } finally {
      setLoading(false);
    }
  }

  async function loadIfsVoucherEditing() {
    setIfsLoading(true);
    try {
      const res = await getIfsVoucherEditing();
      setIfsEditingEnabled(res.data?.enabled || false);
    } catch (err) {
      console.error('Failed to load IFS voucher editing setting', err);
      setIfsError('Failed to load IFS voucher editing setting.');
    } finally {
      setIfsLoading(false);
    }
  }

  async function loadInactivityTimeout() {
    setTimeoutLoading(true);
    try {
      const res = await getInactivityTimeout();
      if (res.data?.timeout_minutes != null) {
        setTimeoutMinutes(String(res.data.timeout_minutes));
        setTimeoutIsDefault(Boolean(res.data.is_default));
      }
    } catch (err) {
      console.error('Failed to load inactivity timeout setting', err);
      setTimeoutError('Failed to load inactivity timeout setting.');
    } finally {
      setTimeoutLoading(false);
    }
  }

  async function handleSaveTimeout() {
    const mins = parseInt(timeoutMinutes, 10);
    if (isNaN(mins) || mins < 1 || mins > 480) {
      setTimeoutError('Please enter a whole number between 1 and 480 minutes.');
      return;
    }
    setTimeoutSaving(true);
    setTimeoutMessage('');
    setTimeoutError('');
    try {
      const res = await setInactivityTimeoutApi(mins);
      setTimeoutMinutes(String(mins));
      setTimeoutIsDefault(false);
      setTimeoutMessage(res.data?.message || `Inactivity timeout updated to ${mins} minute(s).`);
      window.dispatchEvent(new CustomEvent('inactivity-timeout-updated', { detail: { timeout_minutes: mins } }));
    } catch (err) {
      console.error('Failed to save inactivity timeout', err);
      setTimeoutError(err?.response?.data?.message || 'Failed to update inactivity timeout.');
    } finally {
      setTimeoutSaving(false);
    }
  }

  async function handleSave() {
    if (!minDate) {
      setError('Please select a date.');
      return;
    }
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await setDateLimitApi(minDate);
      setMessage(res.data?.message || 'Date limit updated successfully.');
      setIsDefault(false);
    } catch (err) {
      console.error('Failed to save date limit', err);
      setError(err?.response?.data?.message || 'Failed to update date limit.');
    } finally {
      setSaving(false);
    }
  }

  async function handleIfsToggle() {
    const newValue = !ifsEditingEnabled;
    setIfsSaving(true);
    setIfsMessage('');
    setIfsError('');
    try {
      const res = await setIfsVoucherEditingApi(newValue);
      setIfsEditingEnabled(newValue);
      setIfsMessage(res.data?.message || `IFS Voucher editing ${newValue ? 'enabled' : 'disabled'} successfully.`);
    } catch (err) {
      console.error('Failed to toggle IFS voucher editing', err);
      setIfsError(err?.response?.data?.message || 'Failed to update IFS voucher editing setting.');
    } finally {
      setIfsSaving(false);
    }
  }

  async function loadReminderExclusions() {
    setExclusionsLoading(true);
    setExclusionsError('');
    try {
      const res = await getReminderExclusions();
      setExcludedEmails(Array.isArray(res.data?.excluded_emails) ? res.data.excluded_emails : []);
    } catch (err) {
      console.error('Failed to load reminder exclusions', err);
      setExclusionsError(err?.response?.data?.message || 'Failed to load reminder email exclusions.');
    } finally {
      setExclusionsLoading(false);
    }
  }

  async function handleSearchLocalUsers(query) {
    setEmailQuery(query);
    setExclusionsMessage('');
    setExclusionsError('');

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setUserSearchResults([]);
      return;
    }

    setSearchingUsers(true);
    try {
      // local_only=true prevents LDAP upserts while searching emails
      const res = await getUsers({ search: trimmed, limit: 20, local_only: true });
      const users = Array.isArray(res.data?.data) ? res.data.data : [];
      setUserSearchResults(users.filter(u => u.email));
    } catch (err) {
      console.error('Failed to search users for reminder exclusions', err);
      setExclusionsError('Failed to search users.');
      setUserSearchResults([]);
    } finally {
      setSearchingUsers(false);
    }
  }

  async function persistExcludedEmails(nextList, successMsg) {
    setExclusionsSaving(true);
    setExclusionsMessage('');
    setExclusionsError('');
    try {
      const res = await setReminderExclusionsApi(nextList);
      setExcludedEmails(Array.isArray(res.data?.excluded_emails) ? res.data.excluded_emails : nextList);
      setExclusionsMessage(successMsg || res.data?.message || 'Reminder email exclusions updated successfully.');
      return true;
    } catch (err) {
      console.error('Failed to save reminder exclusions', err);
      setExclusionsError(err?.response?.data?.message || 'Failed to update reminder email exclusions.');
      return false;
    } finally {
      setExclusionsSaving(false);
    }
  }

  async function handleAddExcludedEmail(rawEmail) {
    const normalized = String(rawEmail || '').trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!normalized || !emailPattern.test(normalized)) {
      setExclusionsError('Please enter or select a valid email address.');
      return;
    }
    if (excludedEmails.includes(normalized)) {
      setExclusionsError(`${normalized} is already excluded from reminders.`);
      return;
    }

    const ok = await persistExcludedEmails(
      [...excludedEmails, normalized],
      `${normalized} added to reminder exclusions.`
    );
    if (ok) {
      setEmailQuery('');
      setUserSearchResults([]);
    }
  }

  async function handleRemoveExcludedEmail(emailToRemove) {
    const nextList = excludedEmails.filter(e => e !== emailToRemove);
    await persistExcludedEmails(
      nextList,
      `${emailToRemove} removed from reminder exclusions.`
    );
  }

  const dateObj = minDate ? new Date(minDate) : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Application Settings</h2>
        <p className="text-sm text-slate-500 mt-1">Manage system-wide settings for the IOU Manager.</p>
      </div>

      {/* Date Limit Setting */}
      <Card title="Filter Date Limit">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Set the earliest date that users can select in date filters across the application.
            Users will not be able to filter IOUs before this date. This helps control how far back 
            users can view historical data.
          </p>

          {loading ? (
            <div className="h-10 bg-slate-50 rounded animate-pulse" />
          ) : (
            <>
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Minimum Allowed Date
                  </label>
                  <DatePicker
                    selected={dateObj}
                    onChange={(date) => {
                      setMinDate(date ? date.toISOString().slice(0, 10) : '');
                      setMessage('');
                      setError('');
                    }}
                    maxDate={todayDate}
                    dateFormat="yyyy-MM-dd"
                    placeholderText="Select minimum date..."
                    className="px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-200 text-sm w-full sm:w-56"
                    portalId="datepicker-portal"
                  />
                  {isDefault && (
                    <p className="text-xs text-amber-600 mt-1">
                      ⚠ Currently using default (first day of current month). Set a custom date to override.
                    </p>
                  )}
                </div>
                <button
                  onClick={handleSave}
                  disabled={saving || !minDate}
                  className="px-5 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-700 text-white text-sm font-medium hover:from-blue-600 hover:to-blue-800 transition-all disabled:opacity-50 shadow-sm"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>

              {message && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                  {message}
                </div>
              )}
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}
            </>
          )}

          {/* How date limits work - inside same card to avoid overlap issues */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-start gap-3">
              <div className="text-blue-500 mt-0.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              </div>
              <div className="text-sm text-slate-600">
                <p className="font-medium text-slate-700 mb-1">How date limits work</p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-500">
                  <li>The minimum date applies to all date filter pickers across the Dashboard and Redeemed Requests pages</li>
                  <li>Users cannot select dates before this minimum when filtering IOUs</li>
                  <li>If not set, defaults to the first day of the current month</li>
                  <li>Only administrators can change this setting</li>
                  <li>The setting takes effect immediately for all users</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* IFS Voucher Editing Setting */}
      <Card title="IFS Voucher Number Editing">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            When enabled, cashiers and admins can edit IFS Voucher Numbers on completed or reconciled requests.
            Turn this on when corrections are needed, then turn it off to prevent accidental changes.
          </p>

          {ifsLoading ? (
            <div className="h-10 bg-slate-50 rounded animate-pulse" />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    IFS Voucher Editing is currently{' '}
                    <span className={ifsEditingEnabled ? 'text-emerald-600 font-bold' : 'text-red-600 font-bold'}>
                      {ifsEditingEnabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {ifsEditingEnabled
                      ? 'Cashiers and admins can edit IFS Voucher Numbers on request detail pages.'
                      : 'IFS Voucher Numbers are locked and cannot be edited.'}
                  </p>
                </div>
                <button
                  onClick={handleIfsToggle}
                  disabled={ifsSaving}
                  className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    ifsEditingEnabled
                      ? 'bg-emerald-500 focus:ring-emerald-500'
                      : 'bg-slate-300 focus:ring-slate-400'
                  } ${ifsSaving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                      ifsEditingEnabled ? 'translate-x-8' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {ifsMessage && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                  {ifsMessage}
                </div>
              )}
              {ifsError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {ifsError}
                </div>
              )}
            </>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-start gap-3">
              <div className="text-amber-500 mt-0.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="text-sm text-slate-600">
                <p className="font-medium text-slate-700 mb-1">Important</p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-500">
                  <li>Only enable this when IFS Voucher corrections are needed</li>
                  <li>Disable it after corrections are complete to prevent accidental edits</li>
                  <li>All edits are logged in the audit trail for accountability</li>
                  <li>Only cashiers and admins can edit IFS Voucher Numbers</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Session Inactivity Auto-Logout Setting */}
      <Card title="Session Inactivity Auto-Logout">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Configure how many minutes of inactivity must pass before a session timeout prompt appears.
            Once prompted, the user has a 1-minute countdown modal to click Extend Session before being automatically logged out.
          </p>

          {timeoutLoading ? (
            <div className="h-10 bg-slate-50 rounded animate-pulse" />
          ) : (
            <>
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Inactivity Prompt Time (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="480"
                    step="1"
                    value={timeoutMinutes}
                    onChange={(e) => {
                      setTimeoutMinutes(e.target.value);
                      setTimeoutMessage('');
                      setTimeoutError('');
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-200 text-sm w-full sm:w-48"
                  />
                  {timeoutIsDefault && (
                    <p className="text-xs text-slate-500 mt-1">
                      Currently using default (5 minutes of inactivity before 1-minute logout countdown).
                    </p>
                  )}
                </div>
                <button
                  onClick={handleSaveTimeout}
                  disabled={timeoutSaving || !timeoutMinutes}
                  className="px-5 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-700 text-white text-sm font-medium hover:from-blue-600 hover:to-blue-800 transition-all disabled:opacity-50 shadow-sm"
                >
                  {timeoutSaving ? 'Saving...' : 'Save'}
                </button>
              </div>

              {timeoutMessage && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                  {timeoutMessage}
                </div>
              )}
              {timeoutError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {timeoutError}
                </div>
              )}
            </>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-start gap-3">
              <div className="text-blue-500 mt-0.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div className="text-sm text-slate-600">
                <p className="font-medium text-slate-700 mb-1">How automatic logout works</p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-500">
                  <li>Default timeout is 5 minutes; set to 1 minute to prompt after 1 minute without activity</li>
                  <li>Once the modal opens, a 1-minute countdown always runs until the user clicks Extend Session</li>
                  <li>If the user does not extend before the 1-minute countdown finishes, they are automatically logged out</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Reminder Email Exclusions Setting */}
      <Card title="Reminder Email Exclusions">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Exclude specific email addresses from automated overdue expense reminders (both reminder emails and in-app reminder notifications).
            Normal approval assignments and workflow action emails are <strong>not</strong> affected.
          </p>

          {exclusionsLoading ? (
            <div className="h-16 bg-slate-50 rounded animate-pulse" />
          ) : (
            <>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Search user or enter email address
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={emailQuery}
                    onChange={(e) => handleSearchLocalUsers(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddExcludedEmail(emailQuery);
                      }
                    }}
                    placeholder="Search by name, username, or email..."
                    className="flex-1 px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-200 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddExcludedEmail(emailQuery)}
                    disabled={exclusionsSaving || !emailQuery.trim()}
                    className="px-5 py-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-700 text-white text-sm font-medium hover:from-blue-600 hover:to-blue-800 transition-all disabled:opacity-50 shadow-sm"
                  >
                    {exclusionsSaving ? 'Saving...' : 'Add'}
                  </button>
                </div>

                {searchingUsers && (
                  <p className="text-xs text-slate-500">Searching local users...</p>
                )}

                {userSearchResults.length > 0 && (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-48 overflow-y-auto bg-white shadow-sm">
                    {userSearchResults.map((u) => {
                      const normalizedEmail = (u.email || '').trim().toLowerCase();
                      const alreadyExcluded = excludedEmails.includes(normalizedEmail);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          disabled={alreadyExcluded || exclusionsSaving}
                          onClick={() => handleAddExcludedEmail(normalizedEmail)}
                          className="w-full px-3 py-2 text-left hover:bg-blue-50 disabled:hover:bg-white disabled:opacity-60 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">
                              {u.display_name || u.username}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{u.email}</p>
                          </div>
                          <span className={`text-xs font-medium shrink-0 ${alreadyExcluded ? 'text-slate-400' : 'text-blue-600'}`}>
                            {alreadyExcluded ? 'Excluded' : 'Add'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {exclusionsMessage && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
                  {exclusionsMessage}
                </div>
              )}
              {exclusionsError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {exclusionsError}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">
                  Excluded Emails ({excludedEmails.length})
                </p>
                {excludedEmails.length === 0 ? (
                  <div className="p-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    No email addresses are currently excluded from reminders.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                    {excludedEmails.map((email) => (
                      <li
                        key={email}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white"
                      >
                        <span className="text-sm text-slate-700 break-all">{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExcludedEmail(email)}
                          disabled={exclusionsSaving}
                          className="px-3 py-1 rounded-md text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50 shrink-0"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-start gap-3">
              <div className="text-blue-500 mt-0.5">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
              <div className="text-sm text-slate-600">
                <p className="font-medium text-slate-700 mb-1">How reminder exclusions work</p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-500">
                  <li>Excluded addresses do not receive automated overdue expense reminder emails or in-app reminder notifications</li>
                  <li>Applies whether the person is the IOU requester or an approver who approved the IOU</li>
                  <li>Approval assignment, decision, disbursement, and other workflow emails continue normally</li>
                  <li>The reminder job checks hourly and sends reminders every 24 hours; exclusions are matched case-insensitively</li>
                  <li>User search only queries local users and does not trigger directory syncs</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
