import React from 'react';

export const LivestreamEventsView: React.FC = () => (
  <section className="mx-auto max-w-3xl space-y-5">
    <div>
      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">CJ Church</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Christ Jesus TV</h1>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Live broadcasts and chat are not connected yet. This page will be updated when the church stream is ready.
      </p>
    </div>
  </section>
);
