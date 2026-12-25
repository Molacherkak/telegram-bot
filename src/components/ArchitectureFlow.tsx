import React from 'react';
import { ArrowDown, CheckCircle2, Cloud, Database, HardDrive, RefreshCw, Send, ShieldAlert, XCircle } from 'lucide-react';

export const ArchitectureFlow: React.FC = () => {
  return (
    <div className="space-y-8 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white">
        <h2 className="text-xl font-bold text-sky-400 mb-2">جریان اصلی برنامه و قوانین تفکیک حجم (Workflow Logic)</h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          معماری بات با رعایت دقیق اصل سادگی و قابلیت‌اطمینان طراحی شده است. فضای ابری Cloudflare R2 فقط برای فایل‌های حجیم‌تر از حد مجاز تلگرام نقش حافظه موقت (Intermediate Buffer) را بازی می‌کند.
        </p>
      </div>

      {/* Main Flowchart Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Scenario 1: <= 50MB */}
        <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              مسیر مستقیم تلگرام
            </span>
            <h3 className="font-bold text-lg text-emerald-300">فایل‌های ۵۰ مگابایت یا کمتر (≤ 50 MB)</h3>
          </div>

          <p className="text-xs text-slate-400">
            مانند فایل‌های ۲۰ مگابایت یا ۴۹ مگابایت. فایل اصلاً وارد Cloudflare R2 نمی‌شود تا پهنای‌باند و زمان تلف نشود.
          </p>

          <div className="bg-slate-950 p-4 rounded-xl font-mono text-xs text-slate-300 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-200">
              <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-[10px]">1</span>
              <span>دریافت URL و انتخاب کیفیت</span>
            </div>
            <div className="pr-6 text-slate-500"><ArrowDown size={14} /></div>

            <div className="flex items-center gap-2 text-slate-200">
              <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-[10px]">2</span>
              <span>دانلود محلی با yt-dlp در <code>downloads/</code></span>
            </div>
            <div className="pr-6 text-slate-500"><ArrowDown size={14} /></div>

            <div className="flex items-center gap-2 text-emerald-400 font-semibold">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">3</span>
              <span>ارسال مستقیم فایل از حافظه محلی به چت تلگرام</span>
            </div>
            <div className="pr-6 text-slate-500"><ArrowDown size={14} /></div>

            <div className="flex items-center gap-2 text-rose-400">
              <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center text-[10px]">4</span>
              <span>حذف فایل محلی موقت (Cleanup)</span>
            </div>
          </div>

          <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-lg p-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>نتیجه: هیچ ذخیره‌ای در R2 صورت نمی‌گیرد و مصرف صفر است.</span>
          </div>
        </div>

        {/* Scenario 2: > 50MB */}
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
              مسیر واسط Cloudflare R2
            </span>
            <h3 className="font-bold text-lg text-amber-300">فایل‌های بالای ۵۰ مگابایت (&gt; 50 MB)</h3>
          </div>

          <p className="text-xs text-slate-400">
            مانند فایل‌های ۵۱ مگابایت، ۳۰۰ مگابایت یا ۸۰۰ مگابایت (تا سقف حدود ۱ گیگابایت).
          </p>

          <div className="bg-slate-950 p-4 rounded-xl font-mono text-xs text-slate-300 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-200">
              <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-[10px]">1</span>
              <span>دانلود فایل با چانک‌های ایمن بدون مصرف رم</span>
            </div>
            <div className="pr-6 text-slate-500"><ArrowDown size={14} /></div>

            <div className="flex items-center gap-2 text-amber-300">
              <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px]">2</span>
              <span>آپلود تکه‌تکه (Multipart) در Cloudflare R2</span>
            </div>
            <div className="pr-6 text-slate-500"><ArrowDown size={14} /></div>

            <div className="flex items-center gap-2 text-sky-300">
              <span className="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-[10px]">3</span>
              <span>ارسال از طریق آدرس R2 به سرورهای تلگرام</span>
            </div>
            <div className="pr-6 text-slate-500"><ArrowDown size={14} /></div>

            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px]">4</span>
              <span>پس از تایید موفقیت: حذف فایل از R2 + حذف فایل محلی</span>
            </div>
          </div>

          <div className="bg-amber-950/30 border border-amber-800/40 rounded-lg p-3 text-xs text-amber-300 flex items-center gap-2">
            <Cloud size={16} className="shrink-0" />
            <span>R2 صرفاً حافظه موقت است و فایل‌ها بلافاصله پس از ارسال پاک می‌شوند.</span>
          </div>
        </div>
      </div>

      {/* Resilience & Retry Highlight */}
      <div className="bg-gradient-to-l from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
            <RefreshCw size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">منطق تاب‌آوری در زمان بروز خطای تلگرام (Fault Tolerance)</h3>
            <p className="text-xs text-slate-400">اگر ارسال فایل ۸۰۰ مگابایتی به تلگرام شکست بخورد چه رخ می‌دهد؟</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800">
            <div className="text-rose-400 font-bold mb-1 flex items-center gap-1.5">
              <XCircle size={14} /> شکست ارسال تلگرام
            </div>
            <p className="text-slate-400 leading-relaxed">
              اگر در مرحله ارسال به تلگرام اینترنت قطع شود یا خطای موقت پیش بیاید، <strong>فایل R2 هرگز حذف نمی‌شود.</strong>
            </p>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800">
            <div className="text-amber-400 font-bold mb-1 flex items-center gap-1.5">
              <Database size={14} /> حفظ فایل در R2
            </div>
            <p className="text-slate-400 leading-relaxed">
              فایل در باکت R2 محفوظ می‌ماند تا کاربر با زدن دکمه <strong>[🔁 Retry]</strong> بتواند دوباره آن را ارسال کند.
            </p>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800">
            <div className="text-emerald-400 font-bold mb-1 flex items-center gap-1.5">
              <CheckCircle2 size={14} /> عدم دانلود دوباره ۸۰۰ مگابایت!
            </div>
            <p className="text-slate-400 leading-relaxed">
              مجبور نیستید فایل ۸۰۰ مگابایتی را دوباره از سایت اصلی دانلود کنید، مصرف ترافیک و زمان شما حفظ می‌شود.
            </p>
          </div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-sky-400 font-bold mb-1 flex items-center gap-1.5">
            <HardDrive size={14} /> مدیریت منابع و رم
          </div>
          <p className="text-slate-400">
            هرگز فایل ۱ گیگابایتی کامل در RAM لود نمی‌شود؛ جریان داده‌ها بر اساس File Streaming و متادیتای سیستم فایل است.
          </p>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-purple-400 font-bold mb-1 flex items-center gap-1.5">
            <Database size={14} /> کش هوشمند SHA-256
          </div>
          <p className="text-slate-400">
            در صورت ارسال مجدد یک لینک با همان کیفیت، هش URL بررسی شده و فایل آماده قبلی بدون دانلود مجدد تحویل داده می‌شود.
          </p>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-amber-400 font-bold mb-1 flex items-center gap-1.5">
            <ShieldAlert size={14} /> تک‌کاربره و ضد اسپم
          </div>
          <p className="text-slate-400">
            فقط <code>ALLOWED_USER_ID</code> مجاز است. همچنین <code>MAX_CONCURRENT_DOWNLOADS=1</code> مانع از اورلود شدن سرور می‌شود.
          </p>
        </div>

        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-emerald-400 font-bold mb-1 flex items-center gap-1.5">
            <Send size={14} /> سرور Local Bot API
          </div>
          <p className="text-slate-400">
            در صورت فعال‌سازی <code>TELEGRAM_LOCAL_API</code>، سقف ۵۰ مگابایت تلگرام تا ۲ گیگابایت افزایش پیدا می‌کند.
          </p>
        </div>
      </div>
    </div>
  );
};
