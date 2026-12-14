import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Calendar, Clock, MapPin, Users, Check, QrCode, Video, Share2 } from 'lucide-react';
import { ChurchEvent } from '../../types';

export const EventsCalendar: React.FC = () => {
  const { events, toggleRsvp, currentUser } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [checkInPassEvent, setCheckInPassEvent] = useState<ChurchEvent | null>(null);

  const filteredEvents = events.filter((evt) => {
    if (selectedCategory === 'ALL') return true;
    return evt.category === selectedCategory;
  });

  return (
    <div className="space-y-6">
      {/* Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
            Apostolic Schedules &amp; Conferences
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
            Church Programs &amp; Assemblies
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            RSVP for services, reserve seats for family units, and download touchless QR check-in passes.
          </p>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full">
          {[
            { id: 'ALL', label: 'All Gatherings' },
            { id: 'SERVICE', label: 'Sunday Services' },
            { id: 'OUTREACH', label: '1B Mobilizations' },
            { id: 'CONFERENCE', label: 'Conferences' },
            { id: 'BIBLE_STUDY', label: 'Bible Studies' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedCategory(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                selectedCategory === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredEvents.map((evt) => (
          <div
            key={evt.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div className="p-6 space-y-4">
              {/* Event Header metadata */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider text-[10px]">
                      {evt.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(evt.startTime).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {evt.title}
                  </h3>
                </div>

                {/* RSVP indicator */}
                {evt.userRsvpd && (
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1 shrink-0">
                    <Check className="w-3.5 h-3.5" />
                    RSVP&apos;d
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                {evt.description}
              </p>

              {/* Speaker & Location Specs */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>Ministering: <strong>{evt.speaker}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  {evt.locationType === 'ONLINE' ? (
                    <Video className="w-3.5 h-3.5 text-indigo-500" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  )}
                  <span className="truncate">{evt.locationName}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="font-mono tabular-nums">
                    {evt.rsvpCount.toLocaleString()} believers registered
                  </span>
                  {evt.capacity && (
                    <span className="font-mono tabular-nums">
                      Max Capacity: {evt.capacity.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => setCheckInPassEvent(evt)}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                <QrCode className="w-4 h-4 text-slate-400" />
                <span>Mobile Check-In Pass</span>
              </button>

              <button
                onClick={() => toggleRsvp(evt.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
                  evt.userRsvpd
                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                }`}
              >
                {evt.userRsvpd ? 'Cancel Reservation' : 'RSVP / Reserve Seat'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* QR Check-In Pass Modal */}
      {checkInPassEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 text-center space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-600">
                Agape Sanctuary Rapid Entry Pass
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {checkInPassEvent.title}
              </h3>
              <p className="text-xs text-slate-500">
                Attendee: {currentUser.personalInfo.firstName} {currentUser.personalInfo.lastName}
              </p>
            </div>

            {/* QR Code Graphic Box */}
            <div className="w-48 h-48 mx-auto p-4 bg-white rounded-xl border-2 border-indigo-600 shadow-inner flex flex-col items-center justify-center space-y-2">
              {/* Clean high contrast QR code vector */}
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <rect width="100" height="100" fill="white" />
                {/* QR Finder patterns */}
                <rect x="10" y="10" width="24" height="24" fill="black" />
                <rect x="14" y="14" width="16" height="16" fill="white" />
                <rect x="18" y="18" width="8" height="8" fill="black" />

                <rect x="66" y="10" width="24" height="24" fill="black" />
                <rect x="70" y="14" width="16" height="16" fill="white" />
                <rect x="74" y="18" width="8" height="8" fill="black" />

                <rect x="10" y="66" width="24" height="24" fill="black" />
                <rect x="14" y="70" width="16" height="16" fill="white" />
                <rect x="18" y="74" width="8" height="8" fill="black" />

                {/* Simulated Data payload dots */}
                <rect x="42" y="14" width="4" height="8" fill="black" />
                <rect x="50" y="18" width="8" height="4" fill="black" />
                <rect x="42" y="42" width="16" height="16" fill="black" />
                <rect x="46" y="46" width="8" height="8" fill="white" />
                <rect x="66" y="46" width="8" height="4" fill="black" />
                <rect x="78" y="52" width="6" height="6" fill="black" />
                <rect x="18" y="46" width="12" height="4" fill="black" />
                <rect x="46" y="74" width="10" height="10" fill="black" />
                <rect x="68" y="74" width="16" height="6" fill="black" />
              </svg>
            </div>

            <p className="font-mono text-[11px] text-slate-400">
              ID: {currentUser.memberId}-{checkInPassEvent.id}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Present this pass at any sanctuary door or touchless kiosk for immediate automated family check-in.
            </p>

            <button
              onClick={() => setCheckInPassEvent(null)}
              className="w-full py-2.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-medium text-xs rounded-xl transition-colors"
            >
              Done / Close Pass
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
