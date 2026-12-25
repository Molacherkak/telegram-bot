import React, { useEffect, useState } from 'react';
import { Copy, Check, ShieldCheck, AlertCircle, Key, Server, Cloud, RotateCcw } from 'lucide-react';

const STORAGE_KEY = 'telegram_downloader_env_form_v1';

interface EnvFormState {
  botToken: string;
  userId: string;
  limitMb: string;
  r2Endpoint: string;
  r2AccessKey: string;
  r2SecretKey: string;
  r2Bucket: string;
  r2PublicUrl: string;
  localApi: boolean;
  apiBase: string;
  concurrency: string;
}

const DEFAULT_FORM_STATE: EnvFormState = {
  botToken: '123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ',
  userId: '123456789',
  limitMb: '50',
  r2Endpoint: 'https://<ACCOUNT_ID>.r2.cloudflarestorage.com',
  r2AccessKey: 'your_r2_access_key',
  r2SecretKey: 'your_r2_secret_key',
  r2Bucket: 'my-downloader-temp',
  r2PublicUrl: 'https://pub-<hash>.r2.dev',
  localApi: false,
  apiBase: 'http://telegram-bot-api:8081',
  concurrency: '1',
};

function loadSavedFormState(): EnvFormState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FORM_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_FORM_STATE;
    return {
      botToken: typeof parsed.botToken === 'string' ? parsed.botToken : DEFAULT_FORM_STATE.botToken,
      userId: typeof parsed.userId === 'string' ? parsed.userId : DEFAULT_FORM_STATE.userId,
      limitMb: typeof parsed.limitMb === 'string' ? parsed.limitMb : DEFAULT_FORM_STATE.limitMb,
      r2Endpoint: typeof parsed.r2Endpoint === 'string' ? parsed.r2Endpoint : DEFAULT_FORM_STATE.r2Endpoint,
      r2AccessKey: typeof parsed.r2AccessKey === 'string' ? parsed.r2AccessKey : DEFAULT_FORM_STATE.r2AccessKey,
      r2SecretKey: typeof parsed.r2SecretKey === 'string' ? parsed.r2SecretKey : DEFAULT_FORM_STATE.r2SecretKey,
      r2Bucket: typeof parsed.r2Bucket === 'string' ? parsed.r2Bucket : DEFAULT_FORM_STATE.r2Bucket,
      r2PublicUrl: typeof parsed.r2PublicUrl === 'string' ? parsed.r2PublicUrl : DEFAULT_FORM_STATE.r2PublicUrl,
      localApi: typeof parsed.localApi === 'boolean' ? parsed.localApi : DEFAULT_FORM_STATE.localApi,
      apiBase: typeof parsed.apiBase === 'string' ? parsed.apiBase : DEFAULT_FORM_STATE.apiBase,
      concurrency: typeof parsed.concurrency === 'string' ? parsed.concurrency : DEFAULT_FORM_STATE.concurrency,
    };
  } catch {
    return DEFAULT_FORM_STATE;
  }
}

export const EnvGenerator: React.FC = () => {
  const [form, setForm] = useState<EnvFormState>(loadSavedFormState);
  const [copied, setCopied] = useState(false);

  const {
    botToken,
    userId,
    limitMb,
    r2Endpoint,
    r2AccessKey,
    r2SecretKey,
    r2Bucket,
    r2PublicUrl,
    localApi,
    apiBase,
    concurrency,
  } = form;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [form]);

  const updateField = <K extends keyof EnvFormState>(key: K, value: EnvFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setForm(DEFAULT_FORM_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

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
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white mb-1">سازنده تعاملی فایل پیکربندی (.env Generator)</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            مشخصات خود را در فرم زیر وارد کنید تا فایل <code>.env</code> نهایی با فرمت دقیق و اعتبارسنجی شده آماده شود (مقادیر به‌صورت خودکار در مرورگر شما ذخیره می‌شوند):
          </p>
        </div>
        <button
          onClick={handleReset}
          className="self-start sm:self-center flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer shrink-0"
          title="پاک کردن مقادیر ذخیره‌شده و بازگشت به پیش‌فرض"
        >
          <RotateCcw size={13} />
          <span>بازنشانی فرم</span>
        </button>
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
                onChange={(e) => updateField('botToken', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">ALLOWED_USER_ID (شناسه عددی شما):</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => updateField('userId', e.target.value)}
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
                onChange={(e) => updateField('r2Endpoint', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">R2_ACCESS_KEY:</label>
              <input
                type="text"
                value={r2AccessKey}
                onChange={(e) => updateField('r2AccessKey', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">R2_SECRET_KEY:</label>
              <input
                type="password"
                value={r2SecretKey}
                onChange={(e) => updateField('r2SecretKey', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">R2_BUCKET (نام باکت):</label>
              <input
                type="text"
                value={r2Bucket}
                onChange={(e) => updateField('r2Bucket', e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">TELEGRAM_UPLOAD_LIMIT_MB:</label>
              <input
                type="number"
                value={limitMb}
                onChange={(e) => updateField('limitMb', e.target.value)}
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
                onChange={(e) => updateField('localApi', e.target.checked)}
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
