import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, Play, Pause, Download, BookOpen, Volume2, SkipForward, SkipBack, CheckCircle2 } from 'lucide-react';

export const DigitalReaderModal: React.FC = () => {
  const { activeDigitalReader, setActiveDigitalReader } = useApp();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentChapter, setCurrentChapter] = useState(1);
  const [downloadStarted, setDownloadStarted] = useState(false);

  if (!activeDigitalReader) return null;

  const isAudio = activeDigitalReader.type === 'AUDIO_SERMON';

  const handleDownload = () => {
    setDownloadStarted(true);
    setTimeout(() => setDownloadStarted(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {isAudio ? (
              <Volume2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            )}
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {isAudio ? 'Agape Media Streamer' : 'Agape Digital Reader'} · {activeDigitalReader.title}
            </h3>
          </div>
          <button
            onClick={() => setActiveDigitalReader(null)}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="flex flex-col sm:flex-row gap-6 items-center">
            <img
              src={activeDigitalReader.coverImage}
              alt={activeDigitalReader.title}
              referrerPolicy="no-referrer"
              className="w-36 h-48 sm:w-44 sm:h-56 object-cover rounded-xl shadow-md border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="flex-1 space-y-3 text-center sm:text-left">
              <span className="text-xs uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400">
                {isAudio ? 'Lossless Audio Series' : 'Official Digital Publication'}
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {activeDigitalReader.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Authored by {activeDigitalReader.author}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeDigitalReader.description}
              </p>

              <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {downloadStarted ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>Download Ready (Offline File)</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Download Offline Package ({isAudio ? 'FLAC/MP3 · 142MB' : 'PDF/ePub · 18MB'})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Audio Player Controls */}
          {isAudio ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Track 0{currentChapter}: The Supernatural Authority of Faith
                </span>
                <span className="font-mono text-slate-400">14:22 / 58:40</span>
              </div>

              {/* Progress bar */}
              <div className="relative w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div className="w-[32%] h-full bg-indigo-600 rounded-full" />
              </div>

              {/* Player buttons */}
              <div className="flex items-center justify-center gap-6 pt-1">
                <button
                  onClick={() => setCurrentChapter((prev) => Math.max(1, prev - 1))}
                  className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  title="Previous Message"
                >
                  <SkipBack className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition-transform active:scale-95"
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </button>
                <button
                  onClick={() => setCurrentChapter((prev) => Math.min(10, prev + 1))}
                  className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  title="Next Message"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            /* E-Book Excerpt Reader */
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3 font-serif text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              <h4 className="font-sans font-bold text-slate-900 dark:text-slate-100 text-sm">
                Chapter 1: The Anatomy of One Billion Souls
              </h4>
              <p>
                &ldquo;To reach a generation of eight billion inhabitants with the uncompromised power of the Gospel requires more than conventional Sunday church buildings. It requires the mobilization of 300,000 disciplined apostolic missionaries, armed with spiritual authority, technological precision, and hearts ablaze with the love of Christ...&rdquo;
              </p>
              <p className="text-xs font-sans text-slate-400">
                Page 12 of 320 · Viewing in Agape Secure Cloud Reader
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
