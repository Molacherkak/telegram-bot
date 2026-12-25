import React, { useState } from 'react';
import { Bot, GitBranch, Code2, Settings, BookOpen, Shield, Cloud, HardDrive, Terminal } from 'lucide-react';
import { ActiveTab } from './types';
import { BotSimulator } from './components/BotSimulator';
import { ArchitectureFlow } from './components/ArchitectureFlow';
import { CodeExplorer } from './components/CodeExplorer';
import { EnvGenerator } from './components/EnvGenerator';
import { DeploymentDocs } from './components/DeploymentDocs';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-sky-500 selection:text-white" dir="rtl">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-cyan-400 p-0.5 shadow-lg flex items-center justify-center">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center text-sky-400">
                  <Bot size={22} />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-bold text-base text-white tracking-tight">
                    Telegram Personal Downloader Bot
                  </h1>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30">
                    v1.0.0
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  پروژه کامل پایتون: yt-dlp + aiogram v3 + Cloudflare R2 + داکر
                </p>
              </div>
            </div>

            {/* Badges */}
            <div className="hidden md:flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                <Shield size={13} className="text-emerald-400" />
                <span>Single User Only</span>
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                <Cloud size={13} className="text-amber-400" />
                <span>Cloudflare R2 (Zero Egress)</span>
              </span>
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300">
                <HardDrive size={13} className="text-sky-400" />
                <span>≤50MB Direct Route</span>
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto py-2 border-t border-slate-800/60 no-scrollbar text-xs font-medium">
            <button
              onClick={() => setActiveTab('simulator')}
              className={`px-4 py-2 rounded-xl flex items-center gap-2 transition cursor-pointer shrink-0 ${
                activeTab === 'simulator'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Bot size={15} />
              <span>شبیه‌ساز زنده بات تلگرام</span>
            </button>

            <button
              onClick={() => setActiveTab('architecture')}
              className={`px-4 py-2 rounded-xl flex items-center gap-2 transition cursor-pointer shrink-0 ${
                activeTab === 'architecture'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <GitBranch size={15} />
              <span>معماری و قوانین تفکیک حجم</span>
            </button>

            <button
              onClick={() => setActiveTab('code')}
              className={`px-4 py-2 rounded-xl flex items-center gap-2 transition cursor-pointer shrink-0 ${
                activeTab === 'code'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Code2 size={15} />
              <span>کاوشگر سورس‌کد پایتون</span>
            </button>

            <button
              onClick={() => setActiveTab('env')}
              className={`px-4 py-2 rounded-xl flex items-center gap-2 transition cursor-pointer shrink-0 ${
                activeTab === 'env'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Settings size={15} />
              <span>سازنده فایل .env</span>
            </button>

            <button
              onClick={() => setActiveTab('docs')}
              className={`px-4 py-2 rounded-xl flex items-center gap-2 transition cursor-pointer shrink-0 ${
                activeTab === 'docs'
                  ? 'bg-sky-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <BookOpen size={15} />
              <span>راهنمای ۱۰ سوال و استقرار سرور</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'simulator' && <BotSimulator />}
        {activeTab === 'architecture' && <ArchitectureFlow />}
        {activeTab === 'code' && <CodeExplorer />}
        {activeTab === 'env' && <EnvGenerator />}
        {activeTab === 'docs' && <DeploymentDocs />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-16 py-8 text-center text-xs text-slate-500 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p>ربات شخصی دانلودر تلگرام • طراحی‌شده بر اساس سادگی، سبکی، سرعت و قابلیت‌اطمینان</p>
          <p className="font-mono text-[11px] text-slate-600" dir="ltr">
            Single User Allowed • Cloudflare R2 Buffer • FFmpeg • yt-dlp • aiogram 3.x
          </p>
        </div>
      </footer>
    </div>
  );
}
