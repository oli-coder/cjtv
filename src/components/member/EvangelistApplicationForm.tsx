import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const EvangelistApplicationForm: React.FC = () => {
  const {
    applyForEvangelist,
    firebaseUser,
    myEvangelistApplication,
    openAuthModal,
  } = useApp();

  const [testimony, setTestimony] = useState('');
  const [yearsInFaith, setYearsInFaith] = useState('0');
  const [zoneOrSubCity, setZoneOrSubCity] = useState('');
  const [squadPreference, setSquadPreference] = useState('');
  const [applicationMessage, setApplicationMessage] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const handleApply = async (event: React.FormEvent) => {
    event.preventDefault();
    setApplicationError('');
    setApplicationMessage('');
    setIsApplying(true);
    try {
      await applyForEvangelist({
        testimony,
        yearsInFaith: Number(yearsInFaith),
        assignedSquadPreference: squadPreference,
        zoneOrSubCity,
      });
      setApplicationMessage('Your 300k evangelist application was submitted for review.');
    } catch (error) {
      setApplicationError(error instanceof Error ? error.message : 'Unable to submit your application.');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">Apply to the 300k Evangelist program</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Any signed-in account can apply. Applying does not change your church membership or create a missionary login.
      </p>
      {!firebaseUser ? (
        <button
          type="button"
          onClick={openAuthModal}
          className="mt-5 min-h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Sign in or create an account to apply
        </button>
      ) : myEvangelistApplication?.workerApprovalStatus === 'PENDING_APPROVAL' ||
        myEvangelistApplication?.workerApprovalStatus === 'APPROVED' ? (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          Application status:{' '}
          <strong>
            {myEvangelistApplication.workerApprovalStatus === 'APPROVED' ? 'Approved' : 'Pending review'}
          </strong>
        </div>
      ) : (
        <form onSubmit={(event) => void handleApply(event)} className="mt-5 space-y-4">
          {applicationError && (
            <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {applicationError}
            </p>
          )}
          {applicationMessage && (
            <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
              {applicationMessage}
            </p>
          )}
          {myEvangelistApplication?.workerApprovalStatus === 'REJECTED' && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Your previous application was not approved. You may update your details and apply again.
              {myEvangelistApplication.evangelistApplication?.rejectionReason
                ? ` Reason: ${myEvangelistApplication.evangelistApplication.rejectionReason}`
                : ''}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Zone / sub-city *
              <input
                required
                maxLength={120}
                value={zoneOrSubCity}
                onChange={(event) => setZoneOrSubCity(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Years in faith *
              <input
                required
                type="number"
                min={0}
                max={100}
                value={yearsInFaith}
                onChange={(event) => setYearsInFaith(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300">
            Testimony and reason for applying *
            <textarea
              required
              maxLength={2000}
              rows={5}
              value={testimony}
              onChange={(event) => setTestimony(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300">
            Preferred squad or location (optional)
            <input
              maxLength={120}
              value={squadPreference}
              onChange={(event) => setSquadPreference(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={isApplying}
            className="min-h-11 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isApplying ? 'Submitting…' : 'Apply to participate'}
          </button>
        </form>
      )}
    </section>
  );
};
