import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Tv, Radio, Plus, Calendar, Clock, Video, Users, Check, AlertCircle } from 'lucide-react';
import { ChurchEvent } from '../../types';

export const ProgramsManager: React.FC = () => {
  const { events } = useApp();

  const [streamActive, setStreamActive] = useState(true);
  const [streamUrl, setStreamUrl] = useState('https://www.youtube.com/embed/live_stream?channel=UCagapeglobal');
  const [streamBitrate, setStreamBitrate] = useState('6,500 kbps (1080p60)');
  const [streamLatency, setStreamLatency] = useState('Ultra Low (1.4s)');
  const [savedSettingsNotice, setSavedSettingsNotice] = useState(false);

  const handleSaveStream = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSettingsNotice(true);
    setTimeout(() => setSavedSettingsNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <span className="text-xs uppercase font-semibold text-indigo-600 dark:text-indigo-400 tracking-wider">
          Broadcast Engineering &amp; Global Networks
        </span>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
          Live Streaming &amp; Church Programs Control
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage YouTube Live / Vimeo OTT / AWS IVS feeds, service broadcast schedules, and sermon archiving.
        </p>
      </div>

      {/* Broadcast Master Switch & Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stream Status & Primary Control (2 cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-rose-600 animate-pulse" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Main Sanctuary Broadcast Encoder (Dallas Master Feed)
              </h3>
            </div>

            <button
              onClick={() => setStreamActive(!streamActive)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                streamActive
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {streamActive ? 'ON AIR (BROADCASTING)' : 'STREAM OFFLINE'}
            </button>
          </div>

          <form onSubmit={handleSaveStream} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-500 dark:text-slate-400 block mb-1 font-medium">
                Primary HLS / Video Embed Feed URL:
              </label>
              <input
                type="text"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-500 dark:text-slate-400 block mb-1 font-medium">
                  Encoder Preset / Bitrate:
                </label>
                <input
                  type="text"
                  value={streamBitrate}
                  onChange={(e) => setStreamBitrate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="text-slate-500 dark:text-slate-400 block mb-1 font-medium">
                  Transmission Latency:
                </label>
                <input
                  type="text"
                  value={streamLatency}
                  onChange={(e) => setStreamLatency(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-400">
                Connected Destinations: YouTube Live, Vimeo OTT, Satellite Hub 04.
              </span>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm transition-colors"
              >
                Save Encoder Settings
              </button>
            </div>

            {savedSettingsNotice && (
              <p className="text-[11px] text-emerald-600 font-medium">
                Broadcast encoder parameters updated successfully!
              </p>
            )}
          </form>
        </div>

        {/* Live Audience & Telemetry Monitor (1 col) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Simulcast Metrics
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Concurrent Connected Viewers</span>
              <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                Not connected
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Top Viewing Nations</span>
              <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                1. United States (38%) · 2. Nigeria (29%) · 3. Kenya (14%) · 4. Brazil (11%)
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">Auto Sermon Archiving</span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Recording to Cloud Video Vault</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Program Schedule Management Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Upcoming Program Schedule &amp; RSVPs
          </h3>
          <span className="text-xs text-slate-400">
            {events.length} Services in Calendar
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">Service / Assembly Title</th>
                <th className="py-3 px-3">Classification</th>
                <th className="py-3 px-3">Date &amp; Time</th>
                <th className="py-3 px-3">Format</th>
                <th className="py-3 px-3">Registered Believers</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {events.map((evt) => (
                <tr key={evt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                    {evt.title}
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                    {evt.category}
                  </td>
                  <td className="py-3 px-3 text-slate-500 font-mono text-[11px]">
                    {new Date(evt.startTime).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
                      {evt.locationType}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {evt.rsvpCount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => alert(`Broadcasting reminder push notification for ${evt.title}`)}
                      className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-medium"
                    >
                      Send Push Alert
                    </button>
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
