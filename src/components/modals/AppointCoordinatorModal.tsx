import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, Shield, Check, Plus } from 'lucide-react';

interface AppointCoordinatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AppointCoordinatorModal: React.FC<AppointCoordinatorModalProps> = ({ isOpen, onClose }) => {
  const {
    addCoordinatorTerritory,
    createCoordinatorAccount,
    getCoordinatorTerritories,
  } = useApp();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [territoryIds, setTerritoryIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [territories, setTerritories] = useState<{ id: string; name: string }[]>([]);
  const [newTerritoryName, setNewTerritoryName] = useState('');
  const [isLoadingTerritories, setIsLoadingTerritories] = useState(false);
  const [isAddingTerritory, setIsAddingTerritory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [territoryError, setTerritoryError] = useState('');
  const [accountResult, setAccountResult] = useState<{
    email: string;
    fullName: string;
    territories: string[];
    temporaryPassword: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setAccountResult(null);
    setErrorMessage('');
    setTerritoryError('');
    setIsLoadingTerritories(true);
    getCoordinatorTerritories()
      .then((records) => {
        if (!active) return;
        setTerritories(records);
        setTerritoryIds(records[0] ? [records[0].id] : []);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load coordinator territories.');
        }
      })
      .finally(() => {
        if (active) setIsLoadingTerritories(false);
      });

    return () => {
      active = false;
    };
  }, [getCoordinatorTerritories, isOpen]);

  if (!isOpen) return null;

  const refreshTerritories = async () => {
    const records = await getCoordinatorTerritories();
    setTerritories(records);
    setTerritoryIds(records[0] ? [records[0].id] : []);
  };

  const handleAddTerritory = async () => {
    setTerritoryError('');
    setIsAddingTerritory(true);
    try {
      await addCoordinatorTerritory(newTerritoryName);
      await refreshTerritories();
      setNewTerritoryName('');
    } catch (error) {
      setTerritoryError(error instanceof Error ? error.message : 'Unable to add this territory.');
    } finally {
      setIsAddingTerritory(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    const assignedTerritories = territories.filter(({ id }) => territoryIds.includes(id));
    if (assignedTerritories.length === 0) {
      setErrorMessage('Add and select at least one territory before appointing a coordinator.');
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await createCoordinatorAccount({
        firstName,
        lastName,
        email,
        phone,
        territoryIds: assignedTerritories.map(({ id }) => id),
        notes,
      });
      setAccountResult({
        email: outcome.member.personalInfo.email,
        fullName: `${outcome.member.personalInfo.firstName} ${outcome.member.personalInfo.lastName}`,
        territories: assignedTerritories.map(({ name }) => name),
        temporaryPassword: outcome.temporaryPassword,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to create the coordinator account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setAccountResult(null);
    setErrorMessage('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 p-6 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Super Admin Authorization
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Create Global Coordinator Account
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
            A Firebase account will be created and assigned the COORDINATOR role. No email is sent; the temporary password is displayed once after the account is created.
          </div>

          {errorMessage && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
              {errorMessage}
            </p>
          )}

          {accountResult ? (
            <div className="space-y-4">
              <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                <h4 className="flex items-center gap-2 font-bold">
                  <Check className="h-4 w-4" />
                  Account created
                </h4>
                <p><strong>Coordinator:</strong> {accountResult.fullName}</p>
                <p><strong>Login email:</strong> {accountResult.email}</p>
                <p><strong>Role:</strong> COORDINATOR</p>
                <p><strong>Territories:</strong> {accountResult.territories.join(', ')}</p>
                {accountResult.temporaryPassword && (
                  <div className="space-y-1 rounded-xl border border-amber-300 bg-amber-100 p-3 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                    <p className="font-bold">Temporary password — shown only in this screen</p>
                    <code className="block select-all break-all rounded-lg bg-white/70 p-2 font-mono text-sm dark:bg-black/20">
                      {accountResult.temporaryPassword}
                    </code>
                    <p>Share it securely and have the coordinator change it after signing in. Do not send it by email.</p>
                  </div>
                )}
                <p className="pt-1">
                  No email was sent. Share the temporary password securely and have the coordinator change it after signing in.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    First name *
                    <input
                      required
                      maxLength={80}
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    Last name *
                    <input
                      required
                      maxLength={80}
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    Email *
                    <input
                      required
                      type="email"
                      maxLength={254}
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    Phone
                    <input
                      type="tel"
                      maxLength={32}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </label>
                </div>

                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  Assigned territories *
                  <select
                    required
                    multiple
                    value={territoryIds}
                    disabled={isLoadingTerritories || territories.length === 0}
                    onChange={(event) => setTerritoryIds(
                      Array.from(event.target.selectedOptions, ({ value }) => value)
                    )}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {territories.map((territory) => (
                      <option key={territory.id} value={territory.id}>{territory.name}</option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500">Use Ctrl or Command to select multiple territories.</span>
                </label>

                {territories.length === 0 && !isLoadingTerritories && (
                  <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                    <p className="text-amber-800 dark:text-amber-200">
                      Add a territory before creating a coordinator account.
                    </p>
                    <div className="flex gap-2">
                      <input
                        maxLength={100}
                        value={newTerritoryName}
                        onChange={(event) => setNewTerritoryName(event.target.value)}
                        placeholder="New territory name"
                        className="min-w-0 flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-slate-900 dark:border-amber-800 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={isAddingTerritory || !newTerritoryName.trim()}
                        onClick={() => void handleAddTerritory()}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {isAddingTerritory ? 'Adding…' : 'Add'}
                      </button>
                    </div>
                    {territoryError && <p role="alert" className="text-rose-700 dark:text-rose-300">{territoryError}</p>}
                  </div>
                )}

                <label className="block font-medium text-slate-700 dark:text-slate-300">
                  Appointment notes
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>

                <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 font-medium text-slate-600 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      isSubmitting ||
                      isLoadingTerritories ||
                      territoryIds.length === 0 ||
                      territories.length === 0
                    }
                    className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? 'Creating account…' : 'Create account & appoint'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
