import React, { useEffect, useState } from 'react';
import { ExternalLink, Train } from 'lucide-react';

export default function NammaMetroCard() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(now);
  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(now);

  return (
    <div className="glass-panel rounded-2xl overflow-hidden border border-white/[0.08] shadow-xl relative h-[340px] group">
      {/* Background Metro Photo from Online */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
        style={{
          backgroundImage: `url('https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Namma_Metro%27s_Purple_Line_trainset.jpg/960px-Namma_Metro%27s_Purple_Line_trainset.jpg')`,
          filter: 'brightness(0.65) contrast(1.1)',
        }}
      />

      {/* Dark overlay with purple/amber brand tint */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/40" />

      {/* Content */}
      <div className="relative z-10 p-4 h-full flex flex-col">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="p-1 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
              <Train className="w-3.5 h-3.5" />
            </span>
            <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider">
              Namma Metro
            </span>
            <span className="ml-auto rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold text-emerald-300">
              BENGALURU TIME
            </span>
          </div>
          <p className="text-[11px] text-gray-300 font-medium">{date}</p>
        </div>

        <div className="my-auto py-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-300">Current local time</p>
          <p className="mt-1 text-4xl font-black tracking-tight text-white tabular-nums">{time}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-gray-200">
            Metro departure times vary by line and day.
          </p>
        </div>

        <div className="space-y-1.5">
          <a
            href="https://english.bmrc.co.in/metro-timings/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-black/70 px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md transition hover:border-amber-300 hover:bg-black/90"
          >
            Official metro timetable
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://commons.wikimedia.org/wiki/File:Namma_Metro%27s_Purple_Line_trainset.jpg"
            target="_blank"
            rel="noreferrer"
            className="block text-center text-[9px] text-gray-400 hover:text-gray-200"
          >
            Photo: Sameer2905 · CC BY-SA 4.0
          </a>
        </div>
      </div>
    </div>
  );
}
