import React, { useState } from 'react';
import { Copy, Check, ShieldCheck, AlertCircle, Info, Key, Server, Cloud } from 'lucide-react';

export const EnvGenerator: React.FC = () => {
  const [botToken, setBotToken] = useState('123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ');
  const [userId, setUserId] = useState('123456789');
  const [limitMb, setLimitMb] = useState('50');
  const [r2Endpoint, setR2Endpoint] = useState('https://<ACCOUNT_ID>.r2.cloudflarestorage.com');
  const [r2AccessKey, setR2AccessKey] = useState('your_r2_access_key');
  const [r2SecretKey, setR2SecretKey] = useState('your_r2_secret_key');
  const [r2Bucket, setR2Bucket] = useState('my-downloader-temp');
  const [r2PublicUrl, setR2PublicUrl] = useState('https://pub-<hash>.r2.dev');
  const [localApi, setLocalApi] = useState(false);
  const [apiBase, setApiBase] = useState('http://telegram-bot-api:8081');
  const [concurrency, setConcurrency] = useState('1');
  const [copied, setCopied] = useState(false);

  const generatedEnv = `# Telegram Bot Configuration
BOT_TOKEN=${botToken}
ALLOWED_USER_ID=${userId}

# Size Threshold (MB)
TELEGRAM_UPLOAD_LIMIT_MB=${limitMb}

# Cloudflare R2 Storage (Intermediate storage for files > ${limitMb}MB)
R2_ENDPOINT=${r2Endpoint}
R2_ACCESS_KEY=${r2AccessKey}
R2_SECRET_KEY=${r2SecretKey}
R2_BUCKET=${r2Bucket}
R2_PUBLIC_BASE_URL=${r2PublicUrl}

# Local Telegram Bot API Server (Optional: allows up to 2000MB direct uploads)
TELEGRAM_LOCAL_API=${localApi ? 'true' : 'false'}
TELEGRAM_API_BASE=${apiBase}

# Concurrency & Cache Limits
MAX_CONCURRENT_DOWNLOADS=${concurrency}
DOWNLOAD_TIMEOUT=3600
FILE_TTL_HOURS=24
CACHE_ENABLED=true

# Storage Folders
TEMP_DIR=./downloads
DATA_DIR=./data
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedEnv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isUserIdValid = /^\d+$/.test(userId.trim()) && parseInt(userId.trim(), 10) > 0;
  const isTokenValid = botToken.trim().length > 15;
  const isR2Valid = r2Endpoint.trim().length > 10 && r2Bucket.trim().length > 2;

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-lg font-bold text-white mb-1">سازنده تعاملی فایل پیکربندی (.env Generator)</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          مشخصات خود را در فرم زیر وارد کنید تا فایل <code>.env</code> نهایی با فرمت دقیق و اعتبارسنجی شده آماده شود:
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-sky-400 flex items-center gap-2">
              <Key size={16} />
              <span>تنظیمات احراز هویت تلگرام</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">BOT_TOKEN (توکن بات از BotFather):</label>
              <input
                type="text"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">ALLOWED_USER_ID (شناسه عددی شما):</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">از طریق @userinfobot دریافت نمایید.</span>
            </div>
          </div>

          <div className="border-b border-slate-800 pb-3 pt-2">
            <h3 className="font-bold text-sm text-amber-400 flex items-center gap-2">
              <Cloud size={16} />
              <span>تنظیمات فضای ابری موقت Cloudflare R2</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1 font-semibold">R2_ENDPOINT (آدرس باکت S3):</label>
              <input
                type="text"
                value={r2Endpoint}
                onChange={(e) => setR2Endpoint(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">R2_ACCESS_KEY:</label>
              <input
                type="text"
                value={r2AccessKey}
                onChange={(e) => setR2AccessKey(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">R2_SECRET_KEY:</label>
              <input
                type="password"
                value={r2SecretKey}
                onChange={(e) => setR2SecretKey(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">R2_BUCKET (نام باکت):</label>
              <input
                type="text"
                value={r2Bucket}
                onChange={(e) => setR2Bucket(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">TELEGRAM_UPLOAD_LIMIT_MB:</label>
              <input
                type="number"
                value={limitMb}
                onChange={(e) => setLimitMb(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>
          </div>

          <div className="border-b border-slate-800 pb-3 pt-2">
            <h3 className="font-bold text-sm text-purple-400 flex items-center gap-2">
              <Server size={16} />
              <span>تنظیمات سرور Local Bot API (اختیاری)</span>
            </h3>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localApi}
                onChange={(e) => setLocalApi(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
            </label>
            <span className="text-slate-300 font-medium">فعال‌سازی Local Telegram Bot API (ارسال مستقیم تا ۲ گیگابایت)</span>
          </div>
        </div>

        {/* Output Preview */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Validation Checklist */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
            <h4 className="font-bold text-white mb-2 flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-emerald-400" />
              <span>وضعیت اعتبارسنجی تنظیمات</span>
            </h4>

            <div className="flex items-center justify-between text-slate-300">
              <span>توکن بات تلگرام:</span>
              {isTokenValid ? (
                <span className="text-emerald-400 flex items-center gap-1">معتبر <Check size={13} /></span>
              ) : (
                <span className="text-rose-400 flex items-center gap-1">ناقص <AlertCircle size={13} /></span>
              )}
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span>شناسه مالک (ALLOWED_USER_ID):</span>
              {isUserIdValid ? (
                <span className="text-emerald-400 flex items-center gap-1">معتبر ({userId}) <Check size={13} /></span>
              ) : (
                <span className="text-rose-400 flex items-center gap-1">باید فقط عدد باشد <AlertCircle size={13} /></span>
              )}
            </div>

            <div className="flex items-center justify-between text-slate-300">
              <span>فضای Cloudflare R2:</span>
              {isR2Valid ? (
                <span className="text-emerald-400 flex items-center gap-1">پیکربندی کامل <Check size={13} /></span>
              ) : (
                <span className="text-amber-400 flex items-center gap-1">ناقص (نیاز برای فایل‌های ۵۰+ مگابایت)</span>
              )}
            </div>
          </div>

          {/* Generated File Box */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex-1 flex flex-col shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <span className="font-mono text-xs text-sky-400 font-bold">.env</span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check size={13} />
                    <span>کپی شد!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>کپی محتوای .env</span>
                  </>
                )}
              </button>
            </div>

            <pre className="flex-1 overflow-auto font-mono text-[11px] text-slate-300 select-text p-2 leading-relaxed" dir="ltr">
              {generatedEnv}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
