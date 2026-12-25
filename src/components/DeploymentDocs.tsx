import React, { useState } from 'react';
import { BookOpen, Copy, Check, ChevronDown, ChevronUp, Terminal, Shield, HelpCircle, Server } from 'lucide-react';

interface FaqItem {
  id: number;
  title: string;
  summary: string;
  content: React.ReactNode;
}

export const DeploymentDocs: React.FC = () => {
  const [openId, setOpenId] = useState<number | null>(1);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const copyCommand = (cmd: string, key: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedIndex(key);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const FAQS: FaqItem[] = [
    {
      id: 1,
      title: '۱. چگونه Telegram Bot بسازم؟',
      summary: 'ساخت ربات در ربات رسمی BotFather و دریافت توکن HTTP API',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>برای ایجاد ربات در تلگرام مراحل زیر را انجام دهید:</p>
          <ol className="list-decimal list-inside space-y-2 pr-2">
            <li>در نوار جستجوی تلگرام آیدی <strong>@BotFather</strong> را جستجو و چت را Start کنید.</li>
            <li>دستور <code>/newbot</code> را بفرستید.</li>
            <li>یک نام نمایشی (مانند <code>My Personal Downloader</code>) وارد کنید.</li>
            <li>یک یوزرنیم یکتا انتخاب کنید که به کلمه <code>bot</code> ختم شود (مانند <code>my_dl_2026_bot</code>).</li>
            <li>پدر بات‌ها یک توکن شبیه <code>123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ</code> به شما می‌دهد؛ آن را برای <code>BOT_TOKEN</code> ذخیره کنید.</li>
          </ol>
        </div>
      ),
    },
    {
      id: 2,
      title: '۲. چگونه User ID خودم را پیدا کنم؟',
      summary: 'دریافت شناسه عددی یکتای تلگرام برای تنظیم ALLOWED_USER_ID',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>چون این ربات فقط برای استفاده شخصی شماست، باید User ID عددی خود را در <code>ALLOWED_USER_ID</code> قرار دهید:</p>
          <ol className="list-decimal list-inside space-y-2 pr-2">
            <li>به ربات تلگرامی <strong>@userinfobot</strong> یا <strong>@raw_data_bot</strong> پیام دهید.</li>
            <li>ربات بلافاصله یک عدد چندرقمی تحت عنوان <code>Id</code> به شما نشان می‌دهد (مثلاً <code>123456789</code>).</li>
            <li>این عدد را دقیقاً در متغیر <code>ALLOWED_USER_ID</code> در فایل <code>.env</code> وارد کنید.</li>
          </ol>
        </div>
      ),
    },
    {
      id: 3,
      title: '۳. چگونه Cloudflare R2 را تنظیم کنم؟',
      summary: 'ایجاد باکت S3 با ترافیک خروجی کاملاً رایگان (Zero Egress Fee)',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>فضای Cloudflare R2 به عنوان بافر موقت برای فایل‌های بزرگتر از ۵۰ مگابایت استفاده می‌شود:</p>
          <ol className="list-decimal list-inside space-y-2 pr-2">
            <li>وارد پنل کلودفلر شوید (<a href="https://dash.cloudflare.com" target="_blank" rel="noreferrer" className="text-sky-400 underline">dash.cloudflare.com</a>).</li>
            <li>از منوی کناری گزینه <strong>R2 Object Storage</strong> را انتخاب کنید.</li>
            <li>روی دکمه <strong>Create Bucket</strong> کلیک کنید.</li>
            <li>نامی دلخواه مانند <code>my-downloader-temp</code> وارد کرده و باکت را بسازید.</li>
          </ol>
        </div>
      ),
    },
    {
      id: 4,
      title: '۴. چگونه R2 credentials را دریافت و وارد کنم؟',
      summary: 'تولید Access Key، Secret Key و آدرس Endpoint در پنل کلودفلر',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <ol className="list-decimal list-inside space-y-2 pr-2">
            <li>در منوی R2 کلودفلر، روی گزینه <strong>Manage R2 API Tokens</strong> کلیک کنید.</li>
            <li>دکمه <strong>Create API Token</strong> را بزنید.</li>
            <li>سطح دسترسی را روی <strong>Object Read & Write</strong> بگذارید.</li>
            <li>پس از ساخت، مقادیر <code>Access Key ID</code> و <code>Secret Access Key</code> را کپی کرده و به همراه آدرس Endpoint در <code>.env</code> بگذارید:</li>
          </ol>
          <div className="bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-sky-300" dir="ltr">
            R2_ENDPOINT=https://&lt;ACCOUNT_ID&gt;.r2.cloudflarestorage.com<br />
            R2_ACCESS_KEY=your_access_key<br />
            R2_SECRET_KEY=your_secret_key<br />
            R2_BUCKET=my-downloader-temp
          </div>
        </div>
      ),
    },
    {
      id: 5,
      title: '۵. چگونه FFmpeg را تنظیم کنم؟',
      summary: 'نصب ابزار تبدیل فرمت صدا و تصویر روی لینوکس، مک یا داکر',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>برای ترکیب صدا و تصویر در yt-dlp وجود FFmpeg الزامی است:</p>
          <div className="bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-slate-300 flex items-center justify-between" dir="ltr">
            <span>sudo apt update && sudo apt install -y ffmpeg</span>
            <button
              onClick={() => copyCommand('sudo apt update && sudo apt install -y ffmpeg', 'ffmpeg')}
              className="text-slate-400 hover:text-white"
            >
              {copiedIndex === 'ffmpeg' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>
          <p className="text-[11px] text-slate-400">نکته: در صورت استفاده از داکر، FFmpeg به طور خودکار درون کانتینر نصب می‌شود و نیازی به کار دستی نیست.</p>
        </div>
      ),
    },
    {
      id: 6,
      title: '۶. چگونه Local Telegram Bot API را اجرا کنم؟ (اختیاری)',
      summary: 'افزایش محدودیت آپلود ربات تلگرام از ۵۰ مگابایت به ۲ گیگابایت',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>اگر بخواهید فایل‌های بزرگتر را بدون محدودیت ۵۰ مگابایت مستقیماً آپلود کنید:</p>
          <ol className="list-decimal list-inside space-y-1.5 pr-2">
            <li>از سایت <a href="https://my.telegram.org" target="_blank" rel="noreferrer" className="text-sky-400 underline">my.telegram.org</a> یک api_id و api_hash بسازید.</li>
            <li>در فایل <code>.env</code> قرار دهید: <code>TELEGRAM_LOCAL_API=true</code></li>
            <li>در داکر با دستور <code>docker compose --profile local-api up -d</code> سرویس را اجرا نمایید.</li>
          </ol>
        </div>
      ),
    },
    {
      id: 7,
      title: '۷. چگونه .env را تنظیم کنم؟',
      summary: 'ساخت فایل از روی .env.example و وارد کردن مقادیر اصلی',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <p>کافیست دستور زیر را اجرا کنید:</p>
          <div className="bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-slate-300" dir="ltr">
            cp .env.example .env && nano .env
          </div>
          <p>می‌توانید از تب <strong>«سازنده .env»</strong> در بالای همین صفحه برای تولید فوری محتوا استفاده کنید.</p>
        </div>
      ),
    },
    {
      id: 8,
      title: '۸. چگونه Bot را با پایتون اجرا کنم؟',
      summary: 'راه‌اندازی با محیط مجازی venv و شروع به کار سریع',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-slate-300 space-y-1" dir="ltr">
            <div>python3 -m venv venv</div>
            <div>source venv/bin/activate</div>
            <div>pip install -r requirements.txt</div>
            <div>python3 -m unittest discover tests</div>
            <div>python -m app.main</div>
          </div>
        </div>
      ),
    },
    {
      id: 9,
      title: '۹. چگونه ربات را با Docker اجرا کنم؟',
      summary: 'اجرای بی‌دغدغه و پایدار در پس‌زمینه با یک دستور',
      content: (
        <div className="space-y-3 text-xs leading-relaxed text-slate-300">
          <div className="bg-slate-950 p-3 rounded-xl font-mono text-[11px] text-slate-300 space-y-1" dir="ltr">
            <div># بیلد و اجرا در پس‌زمینه</div>
            <div>docker compose up -d --build</div>
            <div className="pt-2"># مشاهده لاگ‌ها به صورت زنده</div>
            <div>docker compose logs -f bot</div>
          </div>
        </div>
      ),
    },
    {
      id: 10,
      title: '۱۰. رفع خطاهای رایج (Troubleshooting)',
      summary: 'بررسی خطاهای Unauthorized, FloodWait, SignatureDoesNotMatch و حجم فایل',
      content: (
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-300">
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="font-bold text-rose-400">خطای Unauthorized:</span> شناسه عددی شما با <code>ALLOWED_USER_ID</code> تطابق ندارد.
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="font-bold text-amber-400">خطای SignatureDoesNotMatch در R2:</span> کلیدهای R2_ACCESS_KEY یا R2_SECRET_KEY اشتباه وارد شده یا ساعت سرور هماهنگ نیست (دستور <code>ntpdate</code> اجرا شود).
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
            <span className="font-bold text-sky-400">خطای 400 FloodWait تلگرام:</span> ربات دارای محدودکننده خودکار نرخ (Throttle) با فاصله حداقل ۲ ثانیه‌ای بین ادیت‌هاست تا هرگز با این محدودیت تلگرام مسدود نشوید.
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <h2 className="text-lg font-bold text-white mb-1">راهنمای جامع راه‌اندازی و استقرار (Deployment Guide)</h2>
        <p className="text-xs text-slate-400">
          پاسخ به ۱۰ سوال اساسی راه‌اندازی ربات، پیکربندی کلودفلر R2، رفع خطاهای رایج و راهنمای استقرار روی سرورهای ابری لینوکس:
        </p>
      </div>

      {/* Accordion List */}
      <div className="space-y-3">
        {FAQS.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden transition"
            >
              <button
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full p-4 flex items-center justify-between text-right cursor-pointer hover:bg-slate-850 transition"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-1.5 rounded-lg text-xs font-bold ${isOpen ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'}`}>
                    {faq.id}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">{faq.title}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">{faq.summary}</p>
                  </div>
                </div>

                {isOpen ? <ChevronUp size={16} className="text-sky-400" /> : <ChevronDown size={16} className="text-slate-500" />}
              </button>

              {isOpen && (
                <div className="p-4 pt-2 border-t border-slate-800/80 bg-slate-950/40">
                  {faq.content}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Production Server Deployment Box */}
      <div className="bg-gradient-to-l from-slate-900 via-sky-950/30 to-slate-900 border border-sky-500/30 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
            <Server size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">بهترین روش استقرار روی سرور لینوکس (VPS Deployment)</h3>
            <p className="text-xs text-slate-400">راهکار تضمینی پایداری ۲۴ ساعته برای دانلود فایل‌های ۱ گیگابایتی</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-sky-300">۱. استفاده از حافظه Swap برای فایلهای سنگین</h4>
            <p className="text-slate-400 leading-relaxed">
              اگر سرور شما رم ۱ گیگ دارد، با ساخت یک فایل Swap دو گیگابایتی، از خطای کمبود حافظه در فایل‌های سنگین جلوگیری کنید:
            </p>
            <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-sky-300" dir="ltr">
              sudo fallocate -l 2G /swapfile<br />
              sudo chmod 600 /swapfile<br />
              sudo mkswap /swapfile && sudo swapon /swapfile
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-emerald-300">۲. اجرای همیشگی با Systemd Service</h4>
            <p className="text-slate-400 leading-relaxed">
              فایل <code>/etc/systemd/system/telegram-downloader.service</code> را بسازید تا ربات همیشه در پس‌زمینه زنده بماند:
            </p>
            <div className="bg-slate-900 p-2.5 rounded-lg font-mono text-[11px] text-emerald-300" dir="ltr">
              sudo systemctl enable --now telegram-downloader
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
