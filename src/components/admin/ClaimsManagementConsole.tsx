import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FirebaseClaimRole } from '../../lib/firebase';
import { Member } from '../../types';
import {
  Archive,
  Shield,
  Key,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  Search,
  ExternalLink,
  Flame,
  Plus,
  Trash2,
} from 'lucide-react';

export const ClaimsManagementConsole: React.FC = () => {
  const {
    members,
    activeClaimRole,
    getMemberRoleAssignments,
    getCoordinatorTerritories,
    addCoordinatorTerritory,
    removeCoordinatorTerritory,
    setMemberRole,
    archiveMember,
    getArchivedMembers,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [directoryTab, setDirectoryTab] = useState<'active' | 'archive'>('active');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('ALL');
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [roleAssignments, setRoleAssignments] = useState<Record<string, {
    role: FirebaseClaimRole;
    appointedTerritory?: string;
    appointedTerritoryId?: string;
    assignedTerritoryIds?: string[];
    assignedTerritories?: { id: string; name: string }[];
  }>>({});
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [territories, setTerritories] = useState<{ id: string; name: string }[]>([]);
  const [newTerritoryName, setNewTerritoryName] = useState('');
  const [isAddingTerritory, setIsAddingTerritory] = useState(false);
  const [roleSelections, setRoleSelections] = useState<Record<string, FirebaseClaimRole>>({});
  const [territorySelections, setTerritorySelections] = useState<Record<string, string[]>>({});
  const [archivedMembers, setArchivedMembers] = useState<{
    member: Member;
    archivedAt: string;
    archivedBy: string;
    archivedRole?: FirebaseClaimRole;
    appointedTerritory?: string;
  }[]>([]);
  const [archivedMemberIds, setArchivedMemberIds] = useState<Set<string>>(() => new Set());
  const [isLoadingArchive, setIsLoadingArchive] = useState(false);

  const isSuperAdmin = activeClaimRole === 'SUPER_ADMIN';

  useEffect(() => {
    if (!isSuperAdmin) return;

    let active = true;
    const memberIds = [...new Set(members.map((member) => member.memberId))];

    setIsLoadingRoles(true);
    const loadAssignments = async () => {
      const assignments = [];
      for (let index = 0; index < memberIds.length; index += 100) {
        assignments.push(...await getMemberRoleAssignments(memberIds.slice(index, index + 100)));
      }
      return assignments;
    };

    loadAssignments()
      .then((assignments) => {
        if (!active) return;
        setRoleAssignments(Object.fromEntries(
          assignments.map(({ memberId, ...assignment }) => [memberId, assignment])
        ));
        setErrorToast(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorToast(error instanceof Error ? error.message : 'Unable to load role assignments.');
      })
      .finally(() => {
        if (active) setIsLoadingRoles(false);
      });

    return () => {
      active = false;
    };
  }, [getMemberRoleAssignments, isSuperAdmin, members]);

  useEffect(() => {
    if (!isSuperAdmin) return;

    let active = true;
    getCoordinatorTerritories()
      .then((records) => {
        if (active) setTerritories(records);
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorToast(error instanceof Error ? error.message : 'Unable to load coordinator territories.');
        }
      });

    return () => {
      active = false;
    };
  }, [getCoordinatorTerritories, isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin) return;

    let active = true;
    if (directoryTab === 'archive') setIsLoadingArchive(true);
    getArchivedMembers()
      .then((records) => {
        if (!active) return;
        const sortedRecords = records.sort(
          (first, second) => second.archivedAt.localeCompare(first.archivedAt)
        );
        setArchivedMembers(sortedRecords);
        setArchivedMemberIds(new Set(sortedRecords.map(({ member }) => member.memberId)));
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorToast(error instanceof Error ? error.message : 'Unable to load archived members.');
        }
      })
      .finally(() => {
        if (active && directoryTab === 'archive') setIsLoadingArchive(false);
      });

    return () => {
      active = false;
    };
  }, [directoryTab, getArchivedMembers, isSuperAdmin]);

  const filteredMembers = members.filter((m) => {
    if (archivedMemberIds.has(m.memberId)) return false;
    const nameMatch = `${m.personalInfo.firstName} ${m.personalInfo.lastName} ${m.personalInfo.email}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const userClaim = roleAssignments[m.memberId]?.role || 'MEMBER';

    if (selectedRoleFilter !== 'ALL' && userClaim !== selectedRoleFilter) {
      return false;
    }
    return nameMatch;
  });
  const activeMemberCount = members.filter((member) => !archivedMemberIds.has(member.memberId)).length;

  const handleRoleChange = async (
    memberId: string,
    email: string,
    targetName: string,
    newRole: FirebaseClaimRole,
    territories: { id: string; name: string }[]
  ) => {
    if (!isSuperAdmin) {
      alert('Security violation: Only a SUPER_ADMIN can manage member roles.');
      return;
    }
    setUpdatingMemberId(memberId);
    setErrorToast(null);
    try {
      await setMemberRole(memberId, email, newRole, territories);
      setRoleAssignments((previous) => ({
        ...previous,
        [memberId]: {
          ...previous[memberId],
          role: newRole,
          appointedTerritory: newRole === 'COORDINATOR' ? territories[0]?.name : undefined,
          appointedTerritoryId: newRole === 'COORDINATOR' ? territories[0]?.id : undefined,
          assignedTerritoryIds: newRole === 'COORDINATOR'
            ? territories.map(({ id }) => id)
            : [],
          assignedTerritories: newRole === 'COORDINATOR' ? territories : [],
        },
      }));
      setRoleSelections((previous) => {
        const next = { ...previous };
        delete next[memberId];
        return next;
      });
      setTerritorySelections((previous) => {
        const next = { ...previous };
        delete next[memberId];
        return next;
      });
      setSuccessToast(newRole === 'COORDINATOR'
        ? `${targetName} was assigned as a Global Coordinator for ${territories.map(({ name }) => name).join(', ')}.`
        : `${targetName}'s role was saved as [${newRole}].`);
      setTimeout(() => setSuccessToast(null), 4000);
    } catch (error) {
      setErrorToast(error instanceof Error ? error.message : 'Role update failed.');
      setSuccessToast(null);
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleRemoveTerritory = async (territory: { id: string; name: string }) => {
    if (!window.confirm(`Remove ${territory.name}? It will be removed from all coordinator and missionary assignments. Existing records will remain archived under their original region.`)) return;
    setErrorToast(null);
    try {
      await removeCoordinatorTerritory(territory.id);
      setTerritories(await getCoordinatorTerritories());
      setSuccessToast(`${territory.name} was removed from assignments.`);
      setTimeout(() => setSuccessToast(null), 4000);
    } catch (error) {
      setErrorToast(error instanceof Error ? error.message : 'Unable to remove the territory.');
    }
  };

  const handleAddTerritory = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorToast(null);
    setIsAddingTerritory(true);
    try {
      await addCoordinatorTerritory(newTerritoryName);
      setTerritories(await getCoordinatorTerritories());
      setNewTerritoryName('');
      setSuccessToast('Coordinator territory was added.');
      setTimeout(() => setSuccessToast(null), 4000);
    } catch (error) {
      setErrorToast(error instanceof Error ? error.message : 'Unable to add coordinator territory.');
    } finally {
      setIsAddingTerritory(false);
    }
  };


  const handleArchiveMember = async (member: Member) => {
    const fullName = `${member.personalInfo.firstName} ${member.personalInfo.lastName}`;
    if (!window.confirm(`Archive ${fullName}? Their active role will be removed and the member record will move to the Archive tab.`)) {
      return;
    }

    setUpdatingMemberId(member.memberId);
    setErrorToast(null);
    try {
      await archiveMember(member.memberId);
      setArchivedMemberIds((previous) => new Set(previous).add(member.memberId));
      setRoleAssignments((previous) => {
        const next = { ...previous };
        delete next[member.memberId];
        return next;
      });
      setSuccessToast(`${fullName} was archived and their active role was removed.`);
      setTimeout(() => setSuccessToast(null), 4000);
    } catch (error) {
      setErrorToast(error instanceof Error ? error.message : 'Unable to archive this member.');
      setSuccessToast(null);
    } finally {
      setUpdatingMemberId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold text-[10px] tracking-wider uppercase">
                SECURITY LEVEL: MAXIMUM
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-slate-300 text-xs font-mono">
                Project: cjtv-9985a
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-400" />
              <span>Member Roles &amp; RBAC Directory</span>
            </h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              Super admins manage directory role records securely. Members do not need Firebase Auth accounts; role records do not create login accounts or sign-in permissions.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700 text-xs">
            <Key className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                Your Authenticated Claim
              </span>
              <span className="font-mono font-bold text-amber-400">
                claim.role === '{activeClaimRole}'
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Toast */}
      {successToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{successToast}</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 uppercase">Synchronized</span>
        </div>
      )}
      {errorToast && (
        <div role="alert" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {errorToast}
        </div>
      )}
      {/* Role Definitions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            role: 'SUPER_ADMIN',
            title: 'Super Admin',
            color: 'border-amber-500/30 bg-amber-500/5 text-amber-400',
            badgeBg: 'bg-amber-500/20 text-amber-300',
            desc: 'Apostle Tamrat Tarekegn. Unrestricted access to Financial Ledgers, 300k Approvals, Coordinator Appointments & Claims.',
          },
          {
            role: 'COORDINATOR',
            title: 'Global Coordinator',
            color: 'border-indigo-500/30 bg-indigo-500/5 text-indigo-400',
            badgeBg: 'bg-indigo-500/20 text-indigo-300',
            desc: 'Appointed exclusively by Super Admin. Field operations, 1B soul harvest verification, and squad reinforcement.',
          },
          {
            role: 'FIELD_WORKER',
            title: 'Missionary',
            color: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400',
            badgeBg: 'bg-emerald-500/20 text-emerald-300',
            desc: 'Region-scoped account for new-soul registration and reports awaiting coordinator review.',
          },
          {
            role: 'STAFF',
            title: 'Church Staff',
            color: 'border-blue-500/30 bg-blue-500/5 text-blue-400',
            badgeBg: 'bg-blue-500/20 text-blue-300',
            desc: 'Store inventory management, Livestream/broadcast operations, and general member CRM. Financials locked.',
          },
          {
            role: 'MEMBER',
            title: 'Church Member',
            color: 'border-slate-500/30 bg-slate-500/5 text-slate-400',
            badgeBg: 'bg-slate-500/20 text-slate-300',
            desc: 'Public Church App access, digital bookstore downloads, giving history, and 300k evangelist applicant portal.',
          },
        ].map((card) => (
          <div
            key={card.role}
            className={`p-4 rounded-2xl border ${card.color} space-y-2`}
          >
            <div className="flex items-center justify-between">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider font-mono ${card.badgeBg}`}>
                {card.role}
              </span>
              <Lock className="w-3.5 h-3.5 opacity-60" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              {card.title}
            </h4>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {card.desc}
            </p>
          </div>
        ))}
      </div>

      {isSuperAdmin && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Coordinator Territories
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add and remove regions here, then assign multiple regions to a coordinator.
              </p>
            </div>
            <form onSubmit={(event) => void handleAddTerritory(event)} className="flex gap-2">
              <input
                type="text"
                required
                maxLength={100}
                value={newTerritoryName}
                onChange={(event) => setNewTerritoryName(event.target.value)}
                placeholder="New territory name"
                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={isAddingTerritory || !newTerritoryName.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {isAddingTerritory ? 'Adding…' : 'Add territory'}
              </button>
            </form>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {territories.map((territory) => (
              <span
                key={territory.id}
                className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
              >
                {territory.name}
                <button
                  type="button"
                  onClick={() => void handleRemoveTerritory(territory)}
                  aria-label={`Remove ${territory.name}`}
                  title={`Remove ${territory.name}`}
                  className="text-rose-600 hover:text-rose-800 dark:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
            {territories.length === 0 && (
              <span className="text-xs text-slate-400">No territories added yet.</span>
            )}
          </div>
        </section>
      )}

      {/* Directory Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <button
            type="button"
            aria-pressed={directoryTab === 'active'}
            onClick={() => setDirectoryTab('active')}
            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
              directoryTab === 'active'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Active members ({activeMemberCount})
          </button>
          <button
            type="button"
            aria-pressed={directoryTab === 'archive'}
            onClick={() => setDirectoryTab('archive')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
              directoryTab === 'archive'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            Archive ({archivedMembers.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {directoryTab === 'active' ? 'Member Role Directory' : 'Archived Members'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {directoryTab === 'active'
                ? 'Review roles, archive former members, and remove their active role access.'
                : 'Archived member records are retained here and are no longer in the active directory.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search user or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {directoryTab === 'active' && (
              <select
                value={selectedRoleFilter}
                onChange={(e) => setSelectedRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white"
              >
                <option value="ALL">All Roles</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="COORDINATOR">COORDINATOR</option>
                <option value="STAFF">STAFF</option>
                <option value="MEMBER">MEMBER</option>
              </select>
            )}
          </div>
        </div>
        {directoryTab === 'active' && isLoadingRoles && (
          <p role="status" className="text-xs text-slate-500 dark:text-slate-400">
            Loading member role assignments…
          </p>
        )}
        {directoryTab === 'archive' && isLoadingArchive && (
          <p role="status" className="text-xs text-slate-500 dark:text-slate-400">
            Loading archived members…
          </p>
        )}

        {/* Claims Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">User &amp; Email</th>
                <th className="py-3 px-3">Location</th>
                {directoryTab === 'active' ? (
                  <>
                    <th className="py-3 px-3">Member Role</th>
                    <th className="py-3 px-3">Jurisdiction / Details</th>
                    <th className="py-3 px-3 text-right">Super Admin Authority</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-3">Archived Role</th>
                    <th className="py-3 px-3">Jurisdiction / Details</th>
                    <th className="py-3 px-3">Archived On</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {directoryTab === 'active' ? filteredMembers.map((m) => {
                const assignment = roleAssignments[m.memberId];
                const memberRole = assignment?.role || 'MEMBER';
                const selectedRole = roleSelections[m.memberId] || memberRole;
                const selectedTerritoryIds = territorySelections[m.memberId] ??
                  assignment?.assignedTerritoryIds ??
                  (assignment?.appointedTerritoryId || m.appointedTerritoryId
                    ? [assignment?.appointedTerritoryId || m.appointedTerritoryId || '']
                    : []);

                return (
                  <tr key={m.memberId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-600 dark:text-slate-300">
                          {m.personalInfo.firstName[0]}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white block">
                            {m.personalInfo.firstName} {m.personalInfo.lastName}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {m.personalInfo.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {m.location.city}, {m.location.country}
                    </td>

                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          memberRole === 'SUPER_ADMIN'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : memberRole === 'COORDINATOR'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : memberRole === 'STAFF'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {memberRole}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-slate-500 text-[11px]">
                      {(assignment?.assignedTerritories?.length || m.appointedTerritories?.length) ? (
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                          {(assignment?.assignedTerritories || m.appointedTerritories || [])
                            .map(({ name }) => name).join(', ')}
                        </span>
                      ) : assignment?.appointedTerritory || m.appointedTerritory ? (
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                          {assignment?.appointedTerritory || m.appointedTerritory}
                        </span>
                      ) : m.membershipType === '300K_WORKER' ? (
                        <span className="text-amber-600 dark:text-amber-400">
                          300k Army ({m.workerApprovalStatus})
                        </span>
                      ) : (
                        'General Assembly'
                      )}
                    </td>

                    <td className="py-3 px-3 text-right">
                      {isSuperAdmin ? (
                        <div className="flex min-w-[270px] flex-wrap items-center justify-end gap-1.5">
                          <select
                            value={selectedRole}
                            disabled={isLoadingRoles || updatingMemberId === m.memberId}
                            title="Update this member's directory role."
                            onChange={(event) => setRoleSelections((previous) => ({
                              ...previous,
                              [m.memberId]: event.target.value as FirebaseClaimRole,
                            }))}
                            className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-slate-900 dark:text-white"
                          >
                            <option value="MEMBER">MEMBER</option>
                            <option value="STAFF">STAFF</option>
                            <option value="COORDINATOR">COORDINATOR</option>
                            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                          </select>
                          {selectedRole === 'COORDINATOR' && (
                            <select
                              value={selectedTerritoryIds}
                              multiple
                              disabled={isLoadingRoles || updatingMemberId === m.memberId}
                              aria-label={`Regions for ${m.personalInfo.firstName} ${m.personalInfo.lastName}`}
                              onChange={(event) => setTerritorySelections((previous) => ({
                                ...previous,
                                [m.memberId]: Array.from(event.target.selectedOptions, ({ value }) => value),
                              }))}
                              className="max-w-40 px-2 py-1 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-slate-900 dark:text-white"
                            >
                              {territories.map((territory) => (
                                <option key={territory.id} value={territory.id}>
                                  {territory.name}
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            disabled={
                              isLoadingRoles ||
                              updatingMemberId === m.memberId ||
                              (selectedRole === 'COORDINATOR' && selectedTerritoryIds.length === 0)
                            }
                            onClick={() => {
                              const selectedTerritories = territories.filter(({ id }) =>
                                selectedTerritoryIds.includes(id)
                              );
                              void handleRoleChange(
                                m.memberId,
                                m.personalInfo.email,
                                `${m.personalInfo.firstName} ${m.personalInfo.lastName}`,
                                selectedRole,
                                selectedTerritories
                              );
                            }}
                            className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleArchiveMember(m)}
                            disabled={isLoadingRoles || updatingMemberId === m.memberId}
                            aria-label={`Archive ${m.personalInfo.firstName} ${m.personalInfo.lastName}`}
                            title="Archive member and remove their active role"
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Locked</span>
                      )}
                    </td>
                  </tr>
                );
              }) : archivedMembers
                .filter(({ member }) => (
                  `${member.personalInfo.firstName} ${member.personalInfo.lastName} ${member.personalInfo.email}`
                    .toLowerCase()
                    .includes(searchQuery.toLowerCase())
                ))
                .map(({ member, archivedAt, archivedRole, appointedTerritory }) => (
                  <tr key={member.memberId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-900 dark:text-white block">
                        {member.personalInfo.firstName} {member.personalInfo.lastName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {member.personalInfo.email}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {member.location.city}, {member.location.country}
                    </td>
                    <td className="py-3 px-3">
                      {archivedRole || 'MEMBER'}
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-[11px]">
                      {appointedTerritory || member.appointedTerritory || 'General Assembly'}
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-[11px]">
                      {archivedAt ? new Date(archivedAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
