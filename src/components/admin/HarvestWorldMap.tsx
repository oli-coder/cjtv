import React, { useState } from 'react';
import {
  CheckCircle,
  Flame,
  Globe2,
  MapPin,
  ShieldAlert,
  Users,
} from 'lucide-react';
import worldMap from '@svg-maps/world';
import { WorkerSquad } from '../../types';

interface HarvestWorldMapProps {
  squads: WorkerSquad[];
  verifiedSouls: number;
  pendingReports: number;
  registeredMissionaries: number;
}

const BILLION_SOUL_TARGET = 1_000_000_000;

interface WorldMapLocation {
  id: string;
  path: string;
}

const projectCoordinate = (lat: number, lng: number) => ({
  x: ((lng + 180) / 360) * 1010,
  y: ((90 - lat) / 180) * 666,
});

const formatCompact = (value: number) =>
  new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);

export const HarvestWorldMap: React.FC<HarvestWorldMapProps> = ({
  squads,
  verifiedSouls,
  pendingReports,
  registeredMissionaries,
}) => {
  const [selectedSquadId, setSelectedSquadId] = useState(squads[0]?.id || '');
  const [activeMetric, setActiveMetric] = useState('pending');
  const selectedSquad = squads.find(({ id }) => id === selectedSquadId) || squads[0];
  const progress = Math.min((verifiedSouls / BILLION_SOUL_TARGET) * 100, 100);
  const remaining = Math.max(BILLION_SOUL_TARGET - verifiedSouls, 0);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="grid lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,.8fr)]">
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Globe2 className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Global 1 Billion Soul Campaign
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Select a campaign marker to inspect its harvest activity.
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 dark:border-indigo-900">
            <svg
              viewBox={worldMap.viewBox}
              role="img"
              aria-label="Interactive world map showing soul-harvest campaign locations"
              className="block h-auto w-full"
            >
              <defs>
                <radialGradient id="mapGlow" cx="50%" cy="45%" r="65%">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity=".32" />
                  <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                </radialGradient>
                <filter id="markerGlow" x="-100%" y="-100%" width="300%" height="300%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <rect width="1010" height="666" fill="url(#mapGlow)" />
              <g fill="#334155" stroke="#64748b" strokeWidth="1" strokeLinejoin="round">
                {worldMap.locations.map((location: WorldMapLocation) => (
                  <path key={location.id} d={location.path} />
                ))}
              </g>
              {squads.map((squad) => {
                const point = projectCoordinate(squad.coordinates.lat, squad.coordinates.lng);
                const selected = selectedSquad?.id === squad.id;
                return (
                  <g
                    key={squad.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${squad.region}: ${formatCompact(squad.soulsWon)} souls won`}
                    onClick={() => setSelectedSquadId(squad.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedSquadId(squad.id);
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {selected && (
                      <circle cx={point.x} cy={point.y} r="25" fill="#f59e0b" opacity=".18">
                        <animate attributeName="r" values="18;30;18" dur="2.2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values=".28;.08;.28" dur="2.2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={selected ? 11 : 8}
                      fill={selected ? '#f59e0b' : '#818cf8'}
                      stroke="#fff"
                      strokeWidth="3"
                      filter="url(#markerGlow)"
                    />
                  </g>
                );
              })}
            </svg>
            {squads.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
                <p className="rounded-xl bg-slate-950/80 px-4 py-3 text-xs text-slate-300 backdrop-blur">
                  No campaign locations have been added to the database yet.
                </p>
              </div>
            )}
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-slate-950/75 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur">
              Click a marker to explore
            </div>
          </div>
        </div>

        <aside className="flex flex-col justify-between border-t border-slate-100 bg-slate-50 p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-950/40 lg:border-l lg:border-t-0">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
              Campaign progress
            </span>
            <div className="mt-2 flex items-end gap-2">
              <strong className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                {formatCompact(verifiedSouls)}
              </strong>
              <span className="pb-1 text-xs text-slate-500">of 1B souls</span>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-amber-400 transition-all duration-700"
                style={{ width: `${Math.max(progress, 0.4)}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-500">
              <span>{progress.toFixed(2)}% reached</span>
              <span>{formatCompact(remaining)} remaining</span>
            </div>
          </div>

          <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-700 dark:border-slate-700">
            <CampaignMetric
              label="Needs review"
              value={pendingReports.toLocaleString()}
              icon={<ShieldAlert className="h-3.5 w-3.5" />}
              tone="text-rose-500"
              active={activeMetric === 'pending'}
              onClick={() => setActiveMetric('pending')}
              suffix="pending reports"
              detail="awaiting review"
            />
            <CampaignMetric
              label="Missionaries"
              value={registeredMissionaries.toLocaleString()}
              icon={<CheckCircle className="h-3.5 w-3.5" />}
              tone="text-emerald-500"
              active={activeMetric === 'missionaries'}
              onClick={() => setActiveMetric('missionaries')}
              suffix="registered accounts"
              detail="database scope"
            />
          </div>
          <p aria-live="polite" className="mt-2 text-[10px] text-slate-500">
            {activeMetric === 'pending' && 'Reports waiting for verification or duplicate review.'}
            {activeMetric === 'missionaries' && 'Missionary accounts registered in your database scope.'}
          </p>

          {selectedSquad && (
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Selected campaign
                  </span>
                  <h4 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {selectedSquad.region}
                  </h4>
                  <p className="text-xs text-slate-500">{selectedSquad.country}</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  <strong className="mt-2 block text-sm text-slate-900 dark:text-white">
                    {selectedSquad.soulsWon.toLocaleString()}
                  </strong>
                  <span className="text-[10px] text-slate-500">Souls won</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                  <Users className="h-3.5 w-3.5 text-indigo-500" />
                  <strong className="mt-2 block text-sm text-slate-900 dark:text-white">
                    {selectedSquad.activeWorkers.toLocaleString()}
                  </strong>
                  <span className="text-[10px] text-slate-500">Active workers</span>
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[10px] text-slate-500">
                  <span>Regional target</span>
                  <span>{Math.round((selectedSquad.soulsWon / selectedSquad.targetSouls) * 100)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.min((selectedSquad.soulsWon / selectedSquad.targetSouls) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};

interface CampaignMetricProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: string;
  active: boolean;
  onClick: () => void;
  suffix: string;
  detail: string;
}

const CampaignMetric: React.FC<CampaignMetricProps> = ({
  label,
  value,
  icon,
  tone,
  active,
  onClick,
  suffix,
  detail,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`w-full px-0 py-4 text-left transition-colors ${
      active
        ? 'text-indigo-700 dark:text-indigo-300'
        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
    }`}
  >
    <span className={`flex items-center gap-1.5 ${tone}`}>
      {icon}
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">
        {label}
      </span>
    </span>
    <div className="mt-2 flex items-end gap-2">
      <strong className="text-3xl font-black tracking-tight tabular-nums text-slate-900 dark:text-white">
        {value}
      </strong>
      <span className="pb-1 text-xs text-slate-500">{suffix}</span>
    </div>
    <div className="mt-2 flex justify-end text-[10px] font-semibold text-slate-500">
      <span>{detail}</span>
    </div>
  </button>
);
