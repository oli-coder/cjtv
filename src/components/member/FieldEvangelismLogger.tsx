import React from 'react';

export const FieldEvangelismLogger: React.FC = () => (
  <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
    <h1 className="text-xl font-bold text-slate-900 dark:text-white">Field logging</h1>
    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
      Field records are unavailable until secure shared storage and worker authorization are configured.
    </p>
    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
      No entries are saved or synchronized from this page.
    </p>
  </section>
);
