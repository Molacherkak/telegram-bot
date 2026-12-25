import React, { useState, useEffect, useRef } from 'react';
import { Send, Play, RotateCcw, AlertTriangle, CheckCircle, Cloud, Film, Music, Shield, Terminal, ArrowRight, Zap, RefreshCw } from 'lucide-react';
import { SimulatedMessage, PresetScenario } from '../types';

const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'direct-20mb',
    title: 'ویدیو ۲۰ مگابایت (≤ 50MB)',
    url: 'https://youtube.com/watch?v=sample20mb',
    fileSizeMb: 20,
    formatLabel: '720p',
    formatId: 'video_720p',
    description: 'تست قانون ۱ و ۲۶: ارسال مستقیم به تلگرام، حذف فایل محلی موقت، عدم ورود به Cloudflare R2',
    expectedRoute: '<= 50MB (مستقیم)',
  },
  {
    id: 'direct-49mb',
    title: 'ویدیو مرزی ۴۹ مگابایت (≤ 50MB)',
    url: 'https://youtube.com/watch?v=sample49mb',
    fileSizeMb: 49,
    formatLabel: '1080p',
    formatId: 'video_1080p',
    description: 'تست آستانه دقیق: حتی فایل ۴۹ مگابایتی هم نباید وارد R2 شود',
    expectedRoute: '<= 50MB (مستقیم)',
  },
  {
    id: 'r2-51mb',
    title: 'ویدیو ۵۱ مگابایت (> 50MB)',
    url: 'https://vimeo.com/sample51mb',
    fileSizeMb: 51,
    formatLabel: '720p',
    formatId: 'video_720p',
    description: 'تست شروع استفاده از Cloudflare R2 به عنوان واسط، انتقال به تلگرام، و پاکسازی پس از ارسال',
    expectedRoute: '> 50MB (از طریق R2)',
  },
  {
    id: 'r2-800mb',
    title: 'ویدیو حجیم ۸۰۰ مگابایت (> 50MB)',
    url: 'https://youtube.com/watch?v=sample800mb',
    fileSizeMb: 800,
    formatLabel: 'Best Quality',
    formatId: 'video_best',
    description: 'تست چانک‌های ۸ مگابایتی، استریم بدون لود در رم، آپلود در R2 و پاکسازی کامل',
    expectedRoute: '> 50MB (از طریق R2)',
  },
  {
    id: 'retry-failure',
    title: 'شکست تلگرام + تست Retry (۸۰۰ مگابایت)',
    url: 'https://youtube.com/watch?v=sample_fail_800mb',
    fileSizeMb: 800,
    formatLabel: '1080p',
    formatId: 'video_1080p',
    description: 'خطا در ارسال تلگرام ➔ فایل در R2 باقی می‌ماند ➔ کاربر با دکمه Retry بدون دانلود مجدد فایل را می‌فرستد',
    expectedRoute: '> 50MB (از طریق R2)',
    simulateFailure: true,
  },
];

export const BotSimulator: React.FC = () => {
  const [messages, setMessages] = useState<SimulatedMessage[]>([
    {
      id: 'init',
      sender: 'bot',
      text: '👋 **سلام! به شبیه‌ساز بات تلگرام دانلودر شخصی خوش آمدید.**\n\nبرای آزمودن منطق دانلود، یک سناریو از لیست بالا انتخاب کنید یا لینک دلخواه خود را در پایین تایپ نمایید.',
      timestamp: '10:00',
    },
  ]);
  const [inputUrl, setInputUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([
    '[INIT] Telegram Personal Downloader Bot initialized.',
    '[CONFIG] Allowed User ID: 123456789 | Limit: 50MB | Concurrency: 1',
  ]);
  const [cachedItems, setCachedItems] = useState<Record<string, boolean>>({});

  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addLog = (text: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-30), `[${timestamp}] ${text}`]);
  };

  const handleSendUrl = async (targetUrl: string, scenario?: PresetScenario) => {
    if (!targetUrl.trim() || isProcessing) return;

    setIsProcessing(true);
    setInputUrl('');

    // 1. User sends URL
    const userMsgId = 'user_' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        sender: 'user',
        text: targetUrl,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    addLog(`[AUTH] User ID 123456789 authorized. URL received: ${targetUrl}`);

    // 2. Checking link...
    const botCheckId = 'check_' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: botCheckId,
        sender: 'bot',
        text: '🔎 Checking link...',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    await new Promise((r) => setTimeout(r, 600));

    // Determine metadata
    const sizeMb = scenario?.fileSizeMb || 45;
    const title = scenario?.title ? scenario.title.split('(')[0].trim() : 'ویدیو نمونه آموزشی پایتون';
    const domain = targetUrl.includes('youtube') ? 'youtube.com' : targetUrl.includes('vimeo') ? 'vimeo.com' : 'web.media';
    const durationStr = '12:45';

    addLog(`[METADATA] Extracted info: title='${title}', duration=765s, est_size=${sizeMb}MB`);

    // 3. Show metadata card with buttons
    const metaCardText = `🎬 **${title}**\n\n⏱ **مدت زمان:** ${durationStr}\n📦 **حجم تخمینی:** ${sizeMb} MB\n🌐 **منبع:** yt-dlp (${domain})\n\n👇 لطفاً کیفیت یا فرمت مورد نظر را انتخاب کنید:`;

    const buttons = [
      { label: '360p (MP4)', actionId: `dl:360p:${sizeMb}:${scenario?.id || 'custom'}` },
      { label: '720p (MP4)', actionId: `dl:720p:${sizeMb}:${scenario?.id || 'custom'}` },
      { label: '1080p (MP4)', actionId: `dl:1080p:${sizeMb}:${scenario?.id || 'custom'}` },
      { label: 'Best Quality', actionId: `dl:best:${sizeMb}:${scenario?.id || 'custom'}` },
      { label: '🎵 MP3 (Audio)', actionId: `dl:mp3:${Math.round(sizeMb * 0.15)}:${scenario?.id || 'custom'}` },
      { label: '🎵 M4A (Audio)', actionId: `dl:m4a:${Math.round(sizeMb * 0.15)}:${scenario?.id || 'custom'}` },
      { label: '❌ انصراف / Cancel', actionId: 'cancel', style: 'danger' as const },
    ];

    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === botCheckId
          ? {
              ...msg,
              text: metaCardText,
              thumbnailUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
              buttons: buttons,
            }
          : msg
      )
    );

    setActiveSession({
      url: targetUrl,
      title,
      sizeMb,
      scenario,
      metaMessageId: botCheckId,
    });

    setIsProcessing(false);
  };

  const handleButtonClick = async (actionId: string, label: string) => {
    if (!activeSession || isProcessing) return;

    if (actionId === 'cancel') {
      addLog(`[CANCEL] User clicked cancel button for session.`);
      setMessages((prev) => [
        ...prev,
        {
          id: 'cancel_' + Date.now(),
          sender: 'bot',
          text: '🛑 عملیات دانلود توسط شما لغو شد.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setActiveSession(null);
      return;
    }

    if (actionId.startsWith('retry:')) {
      await executeRetryTelegramUpload();
      return;
    }

    if (actionId.startsWith('dl:')) {
      const parts = actionId.split(':');
      const formatId = parts[1];
      const targetSize = parseInt(parts[2], 10) || activeSession.sizeMb;
      await executeDownloadPipeline(formatId, targetSize, label);
    }
  };

  const executeDownloadPipeline = async (formatId: string, sizeMb: number, formatLabel: string) => {
    setIsProcessing(true);
    const scenario = activeSession.scenario;
    const url = activeSession.url;
    const title = activeSession.title;
    const isCached = cachedItems[`${url}|${formatId}`];

    // Check Cache
    if (isCached) {
      addLog(`[CACHE] SHA-256 Hit for ${url} (${formatId}). Bypassing internet download.`);
      const cacheMsgId = 'cache_' + Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: cacheMsgId,
          sender: 'bot',
          text: `⚡ **فایل از قبل در Cloudflare R2 آماده است!**\nارسال به تلگرام بدون نیاز به دانلود مجدد...`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      await new Promise((r) => setTimeout(r, 1000));
      setMessages((prev) => [
        ...prev,
        {
          id: 'done_' + Date.now(),
          sender: 'bot',
          text: `✅ فایل با موفقیت از طریق کش به تلگرام ارسال شد.\n🎬 **${title}** (${sizeMb} MB)`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsProcessing(false);
      return;
    }

    // Step 1: Downloading with progress bar
    const progressMsgId = 'prog_' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: progressMsgId,
        sender: 'bot',
        text: '📥 Downloading...\n\n░░░░░░░░░░ 0%\n\nSize: 0 MB / ' + sizeMb + ' MB\nSpeed: 4.8 MB/s\nETA: 00:20',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    addLog(`[DOWNLOAD] Starting yt-dlp download: format=${formatId}, output=downloads/${title}_${formatId}.mp4`);

    // Animate download progress
    for (let percent of [25, 50, 80, 100]) {
      await new Promise((r) => setTimeout(r, 350));
      const filled = Math.round(percent / 10);
      const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);
      const currMb = Math.round((sizeMb * percent) / 100);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === progressMsgId
            ? {
                ...msg,
                text: `📥 Downloading...\n\n${bar} ${percent}%\n\nSize: ${currMb} MB / ${sizeMb} MB\nSpeed: 5.2 MB/s\nETA: 00:0${Math.max(1, 4 - Math.round(percent / 25))}`,
              }
            : msg
        )
      );
    }

    addLog(`[FILESYSTEM] Download completed on disk. Inspecting file metadata: os.path.getsize = ${sizeMb * 1024 * 1024} bytes`);

    // Step 2: Decision Tree based on 50MB limit
    const limitMb = 50;

    if (sizeMb <= limitMb) {
      // ──────── CASE A: <= 50MB ────────
      addLog(`[DECISION] File size ${sizeMb}MB <= ${limitMb}MB ➔ DIRECT TELEGRAM ROUTE (R2 bypassed)`);

      await new Promise((r) => setTimeout(r, 400));
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === progressMsgId
            ? {
                ...msg,
                text: `📤 Sending to Telegram...\n\n██████████ 100%\n\nارسال مستقیم از حافظه محلی به تلگرام...`,
              }
            : msg
        )
      );

      await new Promise((r) => setTimeout(r, 700));
      addLog(`[CLEANUP] Deleted temporary local file: downloads/${title}_${formatId}.mp4`);
      addLog(`[SUCCESS] Direct Telegram upload finished in 1.8s`);

      setMessages((prev) => [
        ...prev,
        {
          id: 'finish_' + Date.now(),
          sender: 'bot',
          text: `✅ **دانلود و ارسال مستقیم با موفقیت به پایان رسید.**\n\n🎬 **${title}**\n📦 **حجم:** ${sizeMb} MB\n🚀 **مسیر:** تلگرام مستقیم (بدون ورود به R2)\n🧹 فایل محلی موقت پاکسازی شد.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          filePill: {
            filename: `${title}_${formatLabel}.mp4`,
            size: `${sizeMb} MB`,
            sourceType: 'direct',
            storageAction: 'مستقیم (R2 بایپس شد)',
          },
        },
      ]);
    } else {
      // ──────── CASE B: > 50MB ────────
      addLog(`[DECISION] File size ${sizeMb}MB > ${limitMb}MB ➔ CLOUDFLARE R2 INTERMEDIATE STORAGE ROUTE`);

      // Upload to R2
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === progressMsgId
            ? {
                ...msg,
                text: `☁️ Uploading to Cloudflare R2...\n\n████░░░░░░ 40%\n\nUploaded: ${Math.round(sizeMb * 0.4)} MB / ${sizeMb} MB\nSpeed: 14.5 MB/s`,
              }
            : msg
        )
      );

      await new Promise((r) => setTimeout(r, 600));

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === progressMsgId
            ? {
                ...msg,
                text: `☁️ Uploading to Cloudflare R2...\n\n██████████ 100%\n\nUploaded: ${sizeMb} MB / ${sizeMb} MB\nآپلود با موفقیت در باکت R2 انجام شد.`,
              }
            : msg
        )
      );

      const r2Key = `temp/session_${Date.now()}/${title}.mp4`;
      addLog(`[R2] Multipart upload completed: ${r2Key}. Presigned URL generated.`);

      // Store in simulated cache
      setCachedItems((prev) => ({ ...prev, [`${url}|${formatId}`]: true }));

      // Simulate failure scenario if selected
      if (scenario?.simulateFailure) {
        addLog(`[ERROR] Telegram upload failed! (Network drop simulation: Telegram API timeout)`);
        addLog(`[CRITICAL] R2 File ${r2Key} PRESERVED for retry. Local file kept.`);

        setMessages((prev) => [
          ...prev,
          {
            id: 'fail_' + Date.now(),
            sender: 'bot',
            text: `❌ **ارسال فایل به تلگرام با خطا مواجه شد.**\n\n💾 **خبر خوب:** فایل با موفقیت در فضای ابری Cloudflare R2 بارگذاری شده است.\nبرای تلاش مجدد، **نیازی به دانلود دوباره ${sizeMb} مگابایت از اینترنت نیست.**`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            buttons: [
              { label: '🔁 تلاش مجدد ارسال (از Cloudflare R2)', actionId: `retry:${r2Key}:${sizeMb}` },
              { label: '❌ انصراف', actionId: 'cancel', style: 'danger' },
            ],
          },
        ]);
        setIsProcessing(false);
        return;
      }

      // Successful telegram delivery
      await new Promise((r) => setTimeout(r, 500));
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === progressMsgId
            ? {
                ...msg,
                text: `📤 Sending from Cloudflare R2 to Telegram...\n\n██████████ 100%\n\nدر حال دریافت توسط سرور تلگرام...`,
              }
            : msg
        )
      );

      await new Promise((r) => setTimeout(r, 700));

      addLog(`[CLEANUP] Deleting R2 object: ${r2Key}`);
      addLog(`[CLEANUP] Deleted local temp file.`);
      addLog(`[SUCCESS] Workflow completed cleanly.`);

      setMessages((prev) => [
        ...prev,
        {
          id: 'finish_' + Date.now(),
          sender: 'bot',
          text: `✅ **فایل با موفقیت از طریق Cloudflare R2 به تلگرام ارسال شد.**\n\n🎬 **${title}**\n📦 **حجم:** ${sizeMb} MB\n☁️ **ذخیره‌ساز:** Cloudflare R2 (فایل با موفقیت از R2 و سرور محلی حذف شد).`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          filePill: {
            filename: `${title}_${formatLabel}.mp4`,
            size: `${sizeMb} MB`,
            sourceType: 'r2',
            storageAction: 'آپلود در R2 ➔ ارسال به تلگرام ➔ حذف از R2',
          },
        },
      ]);
    }

    setIsProcessing(false);
  };

  const executeRetryTelegramUpload = async () => {
    setIsProcessing(true);
    addLog(`[RETRY] User requested retry from Cloudflare R2. Bypassing internet download!`);

    const retryMsgId = 'retry_prog_' + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: retryMsgId,
        sender: 'bot',
        text: '📤 در حال تلاش مجدد برای ارسال فایل از حافظه ابری Cloudflare R2 به تلگرام...',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    await new Promise((r) => setTimeout(r, 1200));

    addLog(`[R2] Deleted R2 object after successful retry.`);
    addLog(`[CLEANUP] Deleted local file.`);
    addLog(`[SUCCESS] Retry succeeded!`);

    setMessages((prev) => [
      ...prev,
      {
        id: 'retry_done_' + Date.now(),
        sender: 'bot',
        text: `✅ **ارسال مجدد با موفقیت انجام شد!**\nفایل از Cloudflare R2 تحویل تلگرام گردید و آبجکت ابری آن جهت جلوگیری از هزینه‌های اضافی حذف شد.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    setIsProcessing(false);
  };

  const resetChat = () => {
    setMessages([
      {
        id: 'init',
        sender: 'bot',
        text: '👋 **سلام! به شبیه‌ساز بات تلگرام دانلودر شخصی خوش آمدید.**\n\nبرای آزمودن منطق دانلود، یک سناریو از لیست بالا انتخاب کنید یا لینک دلخواه خود را در پایین تایپ نمایید.',
        timestamp: '10:00',
      },
    ]);
    setActiveSession(null);
    setIsProcessing(false);
    addLog('[RESET] Chat simulator reset.');
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Preset Scenarios Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30">
            تست سناریوهای آماده
          </span>
          <h3 className="font-bold text-base text-white">تست فوری رفتار ربات در حجم‌های گوناگون</h3>
        </div>
        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          روی هر یک از سناریوهای زیر کلیک کنید تا رفتار واقعی ربات (تفکیک خودکار ۵۰ مگابایت، کلودفلر R2، کش SHA-256 و تاب‌آوری Retry) را در محیط شبیه‌ساز تلگرام مشاهده کنید:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {PRESET_SCENARIOS.map((sc) => {
            const isLarge = sc.fileSizeMb > 50;
            return (
              <button
                key={sc.id}
                disabled={isProcessing}
                onClick={() => handleSendUrl(sc.url, sc)}
                className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between ${
                  sc.simulateFailure
                    ? 'bg-rose-950/30 border-rose-800/50 hover:bg-rose-900/40 text-rose-200'
                    : isLarge
                    ? 'bg-amber-950/20 border-amber-800/40 hover:bg-amber-900/30 text-amber-200'
                    : 'bg-emerald-950/20 border-emerald-800/40 hover:bg-emerald-900/30 text-emerald-200'
                } ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-[1.02]'}`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-1">
                    <span>{sc.fileSizeMb} MB</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40">
                      {sc.expectedRoute}
                    </span>
                  </div>
                  <div className="text-xs font-semibold line-clamp-1">{sc.title}</div>
                  <div className="text-[11px] opacity-75 mt-1 line-clamp-2 leading-tight">
                    {sc.description}
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-medium">
                  <span>اجرای تست</span>
                  <Play size={12} className="rotate-180" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Layout: Chat on Left/Center + Terminal Logs on Side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Telegram Chat Mockup */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[650px] shadow-2xl">
          {/* Telegram Header */}
          <div className="bg-slate-900/90 border-b border-slate-800 px-5 py-3.5 flex items-center justify-between backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow">
                DL
              </div>
              <div>
                <div className="font-bold text-sm text-white flex items-center gap-1.5">
                  <span>Personal Downloader Bot</span>
                  <Shield size={14} className="text-sky-400" />
                </div>
                <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>آنلاین (پشتیبانی از yt-dlp و R2)</span>
                </div>
              </div>
            </div>

            <button
              onClick={resetChat}
              className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition flex items-center gap-1.5"
              title="پاکسازی چت شبیه‌ساز"
            >
              <RotateCcw size={13} />
              <span>ریست چت</span>
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-radial from-slate-900/40 to-slate-950 text-xs">
            {messages.map((m) => {
              const isUser = m.sender === 'user';
              return (
                <div key={m.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 shadow-md ${
                      isUser
                        ? 'bg-sky-600 text-white rounded-br-xs'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-xs'
                    }`}
                  >
                    {/* Thumbnail if present */}
                    {m.thumbnailUrl && (
                      <div className="mb-3 rounded-xl overflow-hidden border border-slate-800">
                        <img
                          src={m.thumbnailUrl}
                          alt="Thumbnail"
                          className="w-full h-36 object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    {/* Message Text */}
                    <div className="whitespace-pre-line leading-relaxed font-sans">
                      {m.text}
                    </div>

                    {/* File Pill */}
                    {m.filePill && (
                      <div className="mt-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400">
                            {m.filePill.filename.endsWith('.mp3') ? <Music size={18} /> : <Film size={18} />}
                          </div>
                          <div>
                            <div className="font-bold text-white text-xs">{m.filePill.filename}</div>
                            <div className="text-[11px] text-slate-400">{m.filePill.size}</div>
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-1 rounded bg-slate-800 text-slate-300">
                          {m.filePill.storageAction}
                        </span>
                      </div>
                    )}

                    {/* Inline Buttons */}
                    {m.buttons && m.buttons.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2">
                        {m.buttons.map((btn) => (
                          <button
                            key={btn.actionId}
                            disabled={isProcessing}
                            onClick={() => handleButtonClick(btn.actionId, btn.label)}
                            className={`py-2 px-2.5 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1.5 ${
                              btn.style === 'danger'
                                ? 'bg-rose-900/40 text-rose-300 hover:bg-rose-900/70 border border-rose-800/50 col-span-2'
                                : btn.actionId.startsWith('retry:')
                                ? 'bg-amber-600 text-white hover:bg-amber-500 col-span-2 font-bold'
                                : 'bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white border border-slate-700'
                            } ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
                          >
                            <span>{btn.label}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="text-[10px] opacity-40 text-left mt-1">
                      {m.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={chatBottomRef} />
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-slate-900 border-t border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendUrl(inputUrl);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="لینک ویدیو یا صدا را اینجا وارد کنید (مثلاً https://youtube.com/watch?v=...)"
                disabled={isProcessing}
                className="flex-1 bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-xl px-4 py-3 focus:outline-none focus:border-sky-500 transition placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={isProcessing || !inputUrl.trim()}
                className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl px-5 py-3 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Send size={14} className="rotate-180" />
                <span>ارسال</span>
              </button>
            </form>
          </div>
        </div>

        {/* Realtime Terminal & Decision Monitor */}
        <div className="lg:col-span-4 space-y-4">
          {/* Rules Checkbox Summary */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h4 className="font-bold text-sm text-white mb-3 flex items-center gap-2">
              <Zap size={16} className="text-amber-400" />
              <span>قوانین رفتاری فعال در شبیه‌ساز</span>
            </h4>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <CheckCircle size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>حجم ≤ 50MB:</strong> مستقیماً به تلگرام فرستاده می‌شود و R2 کاملاً بایپس می‌شود.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                <span><strong>حجم &gt; 50MB:</strong> ابتدا در R2 آپلود، سپس به تلگرام و در پایان از R2 حذف می‌شود.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle size={14} className="text-sky-400 shrink-0 mt-0.5" />
                <span><strong>خطای ارسال تلگرام:</strong> فایل در R2 حفظ می‌شود تا دکمه Retry بدون دانلود مجدد کار کند.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle size={14} className="text-purple-400 shrink-0 mt-0.5" />
                <span><strong>کش هش SHA-256:</strong> لینک تکراری از کش ابری فورا تحویل داده می‌شود.</span>
              </div>
            </div>
          </div>

          {/* Terminal Logs */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col h-[380px]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-xs text-slate-400">
              <span className="flex items-center gap-1.5 text-slate-300 font-mono">
                <Terminal size={14} className="text-sky-400" />
                <span>Python Backend Logs</span>
              </span>
              <span className="text-[10px] text-slate-500">Live Structured Log</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 font-mono text-[11px] text-slate-300 p-1 select-text">
              {logs.map((log, index) => {
                let color = 'text-slate-400';
                if (log.includes('[ERROR]') || log.includes('[CRITICAL]')) color = 'text-rose-400 font-bold';
                else if (log.includes('[DECISION]') || log.includes('[R2]')) color = 'text-amber-300';
                else if (log.includes('[SUCCESS]') || log.includes('[AUTH]')) color = 'text-emerald-400';
                else if (log.includes('[CACHE]')) color = 'text-purple-400';
                return (
                  <div key={index} className={`leading-relaxed ${color} break-all`}>
                    {log}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
