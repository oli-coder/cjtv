import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SoulHarvestEntry } from '../../types';
import { HarvestWorldMap } from './HarvestWorldMap';
import {
  CheckCircle,
  CalendarDays,
  Key,
  Lock,
  Mail,
  MapPin,
  Phone,
  Send,
  UserPlus,
  X,
  User,
  Users,
} from 'lucide-react';

interface SoulHarvestCenterProps {
  view?: 'dashboard' | 'register-soul' | 'add-field-worker';
}

export const SoulHarvestCenter: React.FC<SoulHarvestCenterProps> = ({ view = 'dashboard' }) => {
  const {
    totalSoulsHarvested,
    soulLogs,
    resolveDuplicate,
    hasClaim,
    activeClaimRole,
    openAuthModal,
    firebaseUser,
    activeCoordinatorTerritories,
    fieldWorkers,
    squads,
    createFieldWorker,
    submitSoulReport,
    getCoordinatorTerritories,
    harvestLoadError,
  } = useApp();
  const [territories, setTerritories] = useState<{ id: string; name: string }[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [soulName, setSoulName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [ageGroup, setAgeGroup] = useState<SoulHarvestEntry['ageGroup']>('ADULT');
  const [decisionType, setDecisionType] = useState<SoulHarvestEntry['decisionType']>('FIRST_TIME_SALVATION');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [notes, setNotes] = useState('');
  const [directoryChoice, setDirectoryChoice] = useState<NonNullable<SoulHarvestEntry['directoryChoice']>>('OTHER_INSTITUTION');
  const [institutionName, setInstitutionName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState('');
  const [reportError, setReportError] = useState('');
  const [showAllFieldWorkers, setShowAllFieldWorkers] = useState(false);
  const [workerFirstName, setWorkerFirstName] = useState('');
  const [workerLastName, setWorkerLastName] = useState('');
  const [workerEmail, setWorkerEmail] = useState('');
  const [workerPhone, setWorkerPhone] = useState('');
  const [workerRegionIds, setWorkerRegionIds] = useState<string[]>([]);
  const [isCreatingWorker, setIsCreatingWorker] = useState(false);
  const [workerResult, setWorkerResult] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);
  const [showAllReports, setShowAllReports] = useState(false);
  const [selectedSoul, setSelectedSoul] = useState<SoulHarvestEntry | null>(null);

  const isHarvestAuthorized = hasClaim(['SUPER_ADMIN', 'COORDINATOR', 'FIELD_WORKER']);
  const workerProfile = fieldWorkers.find((worker) => worker.uid === firebaseUser?.uid);

  useEffect(() => {
    if (activeClaimRole !== 'SUPER_ADMIN') return;
    let active = true;
    getCoordinatorTerritories()
      .then((records) => {
        if (active) setTerritories(records);
      })
      .catch((error: unknown) => {
        if (active) setReportError(error instanceof Error ? error.message : 'Unable to load regions.');
      });
    return () => {
      active = false;
    };
  }, [activeClaimRole, getCoordinatorTerritories]);

  const availableRegions = useMemo(() => activeClaimRole === 'SUPER_ADMIN'
    ? territories
    : activeClaimRole === 'COORDINATOR'
      ? activeCoordinatorTerritories
      : (workerProfile?.regionIds || []).map((id, index) => ({
        id,
        name: workerProfile?.regionNames[index] || id,
      })), [
    activeClaimRole,
    activeCoordinatorTerritories,
    territories,
    workerProfile,
  ]);

  useEffect(() => {
    if (!availableRegions.some(({ id }) => id === selectedRegionId)) {
      setSelectedRegionId(availableRegions[0]?.id || '');
    }
  }, [availableRegions, selectedRegionId]);

  const handleSubmitReport = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportError('');
    setReportMessage('');
    const region = availableRegions.find(({ id }) => id === selectedRegionId);
    if (!region) {
      setReportError('Choose an assigned region before submitting this report.');
      return;
    }
    if (directoryChoice === 'OTHER_INSTITUTION' && !institutionName.trim()) {
      setReportError('Enter the other institution name.');
      return;
    }
    setIsSubmittingReport(true);
    try {
      const report = await submitSoulReport({
        soulName: soulName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        ageGroup,
        decisionType,
        city: city.trim(),
        country: country.trim(),
        regionId: region.id,
        regionName: region.name,
        notes: notes.trim(),
        directoryChoice,
        ...(directoryChoice === 'OTHER_INSTITUTION'
          ? { institutionName: institutionName.trim() }
          : {}),
        ...(photoUrl ? { photoUrl } : {}),
      });
      setReportMessage(report.status === 'PENDING_REVIEW'
        ? 'Report submitted and is waiting for coordinator review.'
        : report.status === 'FLAGGED_DUPLICATE'
          ? 'Report saved and flagged for duplicate review.'
          : 'Soul-harvest report saved.');
      setSoulName('');
      setPhone('');
      setEmail('');
      setCity('');
      setNotes('');
      setDirectoryChoice('OTHER_INSTITUTION');
      setInstitutionName('');
      setPhotoUrl('');
      setPhotoError('');
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'Unable to save the report.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPhotoError('');
    if (!file) {
      setPhotoUrl('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setPhotoUrl('');
      setPhotoError('Choose an image file for the soul photo.');
      return;
    }
    if (file.size > 500 * 1024) {
      setPhotoUrl('');
      setPhotoError('The photo must be 500 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result));
    reader.onerror = () => {
      setPhotoUrl('');
      setPhotoError('The selected photo could not be read.');
    };
    reader.readAsDataURL(file);
  };

  const handleCreateWorker = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportError('');
    setWorkerResult(null);
    setIsCreatingWorker(true);
    try {
      const result = await createFieldWorker({
        firstName: workerFirstName,
        lastName: workerLastName,
        email: workerEmail,
        phone: workerPhone,
        regionIds: workerRegionIds,
      });
      setWorkerResult({
        name: result.worker.name,
        email: result.worker.email,
        password: result.temporaryPassword,
      });
      setWorkerFirstName('');
      setWorkerLastName('');
      setWorkerEmail('');
      setWorkerPhone('');
      setWorkerRegionIds([]);
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'Unable to create the missionary account.');
    } finally {
      setIsCreatingWorker(false);
    }
  };

  const handleResolveReport = async (id: string, status: 'VERIFIED' | 'FLAGGED_DUPLICATE') => {
    setReportError('');
    try {
      await resolveDuplicate(id, status);
      setReportMessage(status === 'VERIFIED' ? 'Report marked verified.' : 'Report retained as a flagged duplicate.');
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'Unable to update the report.');
    }
  };

  if (!isHarvestAuthorized) {
    return (
      <div className="mx-auto my-8 max-w-2xl space-y-5 rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center sm:p-12">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
          <Lock className="h-7 w-7" />
        </div>
        <h3 className="text-xl font-bold text-white">1 Billion Harvest Operations</h3>
        <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-400">
          Reporting access is limited to authenticated super admins, coordinators, and assigned missionaries.
        </p>
        <div className="mx-auto max-w-md rounded-2xl border border-slate-700 bg-slate-800/60 p-4 text-left text-xs">
          <span className="text-slate-400">Current role: </span>
          <strong className="font-mono text-rose-400">{activeClaimRole}</strong>
        </div>
        <button onClick={openAuthModal} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700">
          <Key className="h-3.5 w-3.5" /> Sign in
        </button>
      </div>
    );
  }

  const pendingCount = soulLogs.filter((entry) => entry.status !== 'VERIFIED').length;
  const visibleFieldWorkers = showAllFieldWorkers
    ? fieldWorkers
    : fieldWorkers.slice(0, 3);
  const reportsByRegion = [...soulLogs.reduce((counts, entry) => {
    const name = entry.regionName || entry.country || 'Unassigned region';
    const current = counts.get(name) || { reports: 0, verified: 0 };
    current.reports += 1;
    if (entry.status === 'VERIFIED') current.verified += 1;
    counts.set(name, current);
    return counts;
  }, new Map<string, { reports: number; verified: number }>()).entries()];
  const visibleReports = showAllReports ? soulLogs : soulLogs.filter((entry) => entry.status !== 'VERIFIED');

  return (
    <div className="space-y-6">
      {harvestLoadError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
          {harvestLoadError}
        </p>
      )}
      {(reportError || reportMessage) && (
        <p role={reportError ? 'alert' : 'status'} className={`rounded-xl border p-3 text-xs ${
          reportError
            ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
        }`}>
          {reportError || reportMessage}
        </p>
      )}

      {view === 'dashboard' && (
        <HarvestWorldMap
          squads={squads}
          verifiedSouls={totalSoulsHarvested}
          pendingReports={pendingCount}
          registeredMissionaries={fieldWorkers.length}
        />
      )}

      {view === 'dashboard' && (
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {activeClaimRole === 'FIELD_WORKER' ? 'My missionary account' : 'Active missionary accounts'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {activeClaimRole === 'FIELD_WORKER'
                  ? 'Your account and assigned regions.'
                  : 'Accounts assigned to your administrative scope.'}
              </p>
            </div>
            {activeClaimRole !== 'FIELD_WORKER' && fieldWorkers.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllFieldWorkers((value) => !value)}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {showAllFieldWorkers ? 'Show less' : `See all (${fieldWorkers.length})`}
              </button>
            )}
          </div>
          {fieldWorkers.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No active missionary accounts are available in your scope.</p>
          ) : (
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleFieldWorkers.map((worker) => (
                <article key={worker.uid} className="space-y-3 rounded-2xl border border-slate-100 p-4 dark:border-slate-800">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-white">{worker.name}</h4>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle className="h-3 w-3" /> Active
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <p className="flex min-w-0 items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{worker.email}</span>
                    </p>
                    {worker.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {worker.phone}
                      </p>
                    )}
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{worker.regionNames.length ? worker.regionNames.join(', ') : 'No regions assigned'}</span>
                    </p>
                    {worker.createdAt && (
                      <p className="flex items-center gap-2 text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                        Joined {new Date(worker.createdAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className={`grid gap-6 ${view === 'dashboard' ? 'lg:grid-cols-2' : 'mx-auto max-w-3xl'}`}>
        {view === 'register-soul' && (
        <form onSubmit={(event) => void handleSubmitReport(event)} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Send className="h-4 w-4 text-indigo-600" /> Register a newly saved soul
            </h3>
            <p className="mt-1 text-xs text-slate-500">Reports are stored in Firestore, separate from church-member records.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input required maxLength={120} value={soulName} onChange={(event) => setSoulName(event.target.value)} />
            </Field>
            <Field label="Phone">
              <input required maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} />
            </Field>
            <Field label={directoryChoice === 'MEMBERS_DIRECTORY' ? 'Email *' : 'Email'}>
              <input required={directoryChoice === 'MEMBERS_DIRECTORY'} type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
            </Field>
            <Field label="Region">
              <select required value={selectedRegionId} onChange={(event) => setSelectedRegionId(event.target.value)}>
                <option value="">Select assigned region</option>
                {availableRegions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
              </select>
            </Field>
            <Field label="Age group">
              <select value={ageGroup} onChange={(event) => setAgeGroup(event.target.value as SoulHarvestEntry['ageGroup'])}>
                <option value="TEEN">Teen</option><option value="YOUNG_ADULT">Young adult</option><option value="ADULT">Adult</option><option value="SENIOR">Senior</option>
              </select>
            </Field>
            <Field label="Decision">
              <select value={decisionType} onChange={(event) => setDecisionType(event.target.value as SoulHarvestEntry['decisionType'])}>
                <option value="FIRST_TIME_SALVATION">First-time salvation</option><option value="REDEDICATION">Rededication</option><option value="HOLY_SPIRIT_BAPTISM">Holy Spirit baptism</option><option value="PRAYER_HEALING">Prayer / healing</option>
              </select>
            </Field>
            <Field label="City">
              <input required maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} />
            </Field>
            <Field label="Country">
              <input required maxLength={100} value={country} onChange={(event) => setCountry(event.target.value)} />
            </Field>
          </div>
          <fieldset className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <legend className="px-1 text-xs font-medium text-slate-600 dark:text-slate-300">Add this soul to</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-xs ${directoryChoice === 'MEMBERS_DIRECTORY' ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                <input type="radio" name="directoryChoice" value="MEMBERS_DIRECTORY" checked={directoryChoice === 'MEMBERS_DIRECTORY'} onChange={() => setDirectoryChoice('MEMBERS_DIRECTORY')} />
                <Users className="h-4 w-4" /> Members directory
              </label>
              <label className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-xs ${directoryChoice === 'OTHER_INSTITUTION' ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'}`}>
                <input type="radio" name="directoryChoice" value="OTHER_INSTITUTION" checked={directoryChoice === 'OTHER_INSTITUTION'} onChange={() => setDirectoryChoice('OTHER_INSTITUTION')} />
                <User className="h-4 w-4" /> Other institution
              </label>
            </div>
          </fieldset>
          {directoryChoice === 'OTHER_INSTITUTION' && (
            <Field label="Institution name *">
              <input required maxLength={120} value={institutionName} onChange={(event) => setInstitutionName(event.target.value)} />
            </Field>
          )}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
              {photoUrl
                ? <img src={photoUrl} alt={`${soulName || 'Soul'} preview`} className="h-full w-full object-cover" />
                : <User className="h-8 w-8 text-slate-400" />}
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300" htmlFor="soul-photo">Soul photo (optional)</label>
              <input id="soul-photo" type="file" accept="image/*" onChange={handlePhotoChange} className="mt-2 block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 dark:file:bg-indigo-950/40 dark:file:text-indigo-300" />
              <p className="mt-1 text-[10px] text-slate-500">PNG, JPG, or another image format · max 500 KB.</p>
              {photoError && <p role="alert" className="mt-1 text-[10px] text-rose-600">{photoError}</p>}
            </div>
          </div>
          <Field label="Notes">
            <textarea maxLength={1000} rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
          <button type="submit" disabled={isSubmittingReport || !availableRegions.length} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            {isSubmittingReport ? 'Saving report…' : 'Submit report'}
          </button>
        </form>
        )}

        {view === 'add-field-worker' &&
          (activeClaimRole === 'SUPER_ADMIN' || activeClaimRole === 'COORDINATOR') && (
          <form onSubmit={(event) => void handleCreateWorker(event)} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <UserPlus className="h-4 w-4 text-emerald-600" /> Add a missionary
              </h3>
              <p className="mt-1 text-xs text-slate-500">Worker accounts and their region assignments are stored in Firestore.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="First name"><input required maxLength={80} value={workerFirstName} onChange={(event) => setWorkerFirstName(event.target.value)} /></Field>
              <Field label="Last name"><input required maxLength={80} value={workerLastName} onChange={(event) => setWorkerLastName(event.target.value)} /></Field>
              <Field label="Login email"><input required type="email" maxLength={254} value={workerEmail} onChange={(event) => setWorkerEmail(event.target.value)} /></Field>
              <Field label="Phone"><input type="tel" maxLength={32} value={workerPhone} onChange={(event) => setWorkerPhone(event.target.value)} /></Field>
            </div>
            <Field label="Assigned regions">
              <select required multiple value={workerRegionIds} onChange={(event) => setWorkerRegionIds(Array.from(event.target.selectedOptions, ({ value }) => value))}>
                {availableRegions.map((region) => <option key={region.id} value={region.id}>{region.name}</option>)}
              </select>
            </Field>
            <button type="submit" disabled={isCreatingWorker || !availableRegions.length} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              {isCreatingWorker ? 'Creating account…' : 'Create missionary account'}
            </button>
            {workerResult && (
              <div role="status" className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                <p className="font-semibold">{workerResult.name} · {workerResult.email}</p>
                <p>Temporary password: <code className="select-all break-all font-mono">{workerResult.password}</code></p>
                <p>Share securely; no email was sent.</p>
              </div>
            )}
          </form>
        )}
      </section>

      {view === 'dashboard' && <section className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <MapPin className="h-4 w-4 text-indigo-600" /> Harvested region totals
          </h3>
          {reportsByRegion.length === 0 ? (
            <p className="text-xs text-slate-500">No harvest reports have been recorded in your scope.</p>
          ) : reportsByRegion.map(([region, totals]) => (
            <div key={region} className="flex items-center justify-between border-b border-slate-100 py-2 text-xs last:border-0 dark:border-slate-800">
              <span className="font-medium text-slate-700 dark:text-slate-200">{region}</span>
              <span className="text-slate-500">{totals.verified} verified / {totals.reports} reports</span>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Harvest reports</h3>
              <p className="text-xs text-slate-500">Live records visible for your assigned scope.</p>
            </div>
            <button type="button" onClick={() => setShowAllReports((value) => !value)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {showAllReports ? 'Needs review' : 'Show all'} · {showAllReports ? pendingCount : soulLogs.length}
            </button>
          </div>
          {visibleReports.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">
              {soulLogs.length ? 'No reports currently need review.' : 'No reports are saved in Firestore for your assigned scope yet.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400 dark:border-slate-800">
                    <th className="px-3 py-2.5">Soul</th><th className="px-3 py-2.5">Region / location</th>
                    <th className="px-3 py-2.5">Reported by</th><th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleReports.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setSelectedSoul(entry)} className="block text-left font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300">
                          {entry.soulName}
                        </button>
                        <span className="text-[10px] text-slate-500">{entry.decisionType.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{entry.regionName || entry.country} · {entry.city}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{entry.workerName}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{statusLabel(entry.status)}</td>
                      <td className="px-3 py-3 text-slate-500">{new Date(entry.createdAt).toLocaleDateString()}</td>
                      <td className="px-3 py-3 text-right">
                        {entry.status !== 'VERIFIED' && activeClaimRole !== 'FIELD_WORKER' ? (
                          <div className="inline-flex gap-1">
                            <button type="button" onClick={() => void handleResolveReport(entry.id, 'VERIFIED')} className="rounded bg-emerald-50 px-2 py-1 font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">Verify</button>
                            {entry.status === 'PENDING_REVIEW' && <button type="button" onClick={() => void handleResolveReport(entry.id, 'FLAGGED_DUPLICATE')} className="rounded bg-amber-50 px-2 py-1 font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">Flag</button>}
                          </div>
                        ) : <span className="text-slate-400">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>}

      {selectedSoul && (
        <div role="presentation" onMouseDown={() => setSelectedSoul(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="soul-detail-title" onMouseDown={(event) => event.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 p-5 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
                  {selectedSoul.photoUrl
                    ? <img src={selectedSoul.photoUrl} alt={selectedSoul.soulName} className="h-full w-full object-cover" />
                    : <User className="h-8 w-8 text-slate-400" />}
                </div>
                <div>
                  <h3 id="soul-detail-title" className="text-lg font-bold text-slate-900 dark:text-white">{selectedSoul.soulName}</h3>
                  <p className="mt-1 text-xs text-slate-500">{selectedSoul.directoryChoice === 'MEMBERS_DIRECTORY' ? 'Added to Members Directory' : `Other institution: ${selectedSoul.institutionName || 'Not specified'}`}</p>
                </div>
              </div>
              <button type="button" aria-label="Close soul details" onClick={() => setSelectedSoul(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Detail label="Phone" value={selectedSoul.phone} />
              <Detail label="Email" value={selectedSoul.email || 'Not provided'} />
              <Detail label="Age group" value={selectedSoul.ageGroup.replace(/_/g, ' ').toLowerCase()} />
              <Detail label="Decision" value={selectedSoul.decisionType.replace(/_/g, ' ').toLowerCase()} />
              <Detail label="Location" value={`${selectedSoul.city}, ${selectedSoul.country}`} />
              <Detail label="Region" value={selectedSoul.regionName || 'Not assigned'} />
              <Detail label="Institution" value={selectedSoul.institutionName || 'Members Directory'} />
              <Detail label="Status" value={statusLabel(selectedSoul.status)} />
              <Detail label="Reported by" value={selectedSoul.workerName || 'Harvest operator'} />
              <Detail label="Reported on" value={new Date(selectedSoul.createdAt).toLocaleString()} />
              <div className="sm:col-span-2">
                <Detail label="Notes" value={selectedSoul.notes || 'No notes provided'} />
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
    {label}
    {React.cloneElement(children as React.ReactElement<{ className?: string }>, {
      className: 'mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white',
    })}
  </label>
);

const Detail: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
    <strong className="mt-1 block text-xs font-medium text-slate-800 dark:text-slate-200">{value}</strong>
  </div>
);

function statusLabel(status: SoulHarvestEntry['status']) {
  if (status === 'VERIFIED') return 'Verified';
  return status === 'PENDING_REVIEW' ? 'Pending review' : 'Flagged duplicate';
}
