# 📥 ربات دانلودر شخصی تلگرام (Telegram Personal Downloader Bot)

یک ربات دانلودر سبک، سریع و قابل‌اعتماد برای استفاده شخصی، ساخته‌شده با **Python 3.10+**، فریم‌ورک مدرن **aiogram v3**، موتور قدرتمند **yt-dlp**، ابزار **FFmpeg** و سیستم ذخیره‌سازی ابری موقت **Cloudflare R2**.

---

## 🌟 ویژگی‌های کلیدی

- 🎯 **تفکیک هوشمند حجم فایل (قانون اصلی پروژه):**
  - **حجم ≤ 50MB:** دانلود مستقیم بر روی سرور ➔ ارسال بی‌واسطه به تلگرام ➔ حذف فایل محلی موقت (بدون مصرف پهنای‌باند ابری R2).
  - **حجم > 50MB (تا سقف حدود 1GB):** دانلود ➔ آپلود در Cloudflare R2 ➔ ارسال به تلگرام از طریق R2 ➔ حذف فایل از R2 و سرور محلی.
- 🔁 **منطق هوشمند تاب‌آوری (Retry & Fault-Tolerance):** در صورت قطع ارتباط تلگرام حین ارسال فایل‌های حجیم، فایل در Cloudflare R2 حفظ شده و امکان تلاش مجدد بدون نیاز به دانلود دوباره از منبع اینترنتی فراهم است.
- ⚡ **کش محلی مبتنی بر هش SHA-256:** در صورتی که همان لینک قبلاً پردازش شده و هنوز در R2 موجود باشد، از دانلود مجدد صرف‌نظر می‌شود.
- 📊 **پیشرفت لحظه‌ای و امن (Live Progress):** نمایش نوار پیشرفت، سرعت (MB/s)، حجم انتقال‌یافته و زمان باقیمانده (ETA) با مکانیزم Throttle برای جلوگیری از محدودیت‌های Rate-Limit تلگرام.
- 🔒 **امنیت بالا و تک‌کاربره:** فقط `ALLOWED_USER_ID` مجاز به استفاده است؛ عدم افشای کلیدها در لاگ‌ها، اعتبارسنجی آدرس‌ها در برابر حملات SSRF و فیلتر کاراکترهای خطرناک نام فایل.
- 🚀 **پشتیبانی از Local Telegram Bot API:** قابلیت اتصال اختیاری به سرور لوکال بات تلگرام برای ارسال مستقیم فایل‌های تا ۲ گیگابایت.

---

## 📂 ساختار پروژه

```text
telegram-downloader/
│
├── app/
│   ├── bot/
│   │   ├── handlers/
│   │   │   ├── __init__.py
│   │   │   ├── commands.py       # دستورات /start, /help, /status, /cancel
│   │   │   ├── download.py       # بررسی لینک، دریافت متادیتا و ارسال کیبورد
│   │   │   └── callbacks.py      # مدیریت انتخاب کیفیت، دانلود و منطق R2/تلگرام
│   │   ├── keyboards/
│   │   │   ├── __init__.py
│   │   │   └── formats.py        # دکمه‌های شیشه‌ای انتخاب کیفیت و فرمت
│   │   ├── sessions.py           # مدیریت جلسات دانلود، لغو و همزمانی
│   │   └── __init__.py
│   │
│   ├── downloader/
│   │   ├── manager.py            # اعتبارسنجی URL (ضد SSRF) و مدل‌های داده
│   │   ├── yt_dlp.py             # اتصال به yt-dlp، استخراج کیفیت‌ها و هوک پیشرفت
│   │   └── __init__.py
│   │
│   ├── storage/
│   │   ├── base.py               # اینترفیس انتزاعی StorageProvider
│   │   ├── r2.py                 # پیاده‌سازی Cloudflare R2 با boto3 (استریم بدون پرکردن رم)
│   │   └── __init__.py
│   │
│   ├── telegram/
│   │   ├── sender.py             # ارسال مستقیم فایل محلی یا استریم از R2
│   │   └── __init__.py
│   │
│   ├── services/
│   │   ├── progress.py           # فرمت‌بندی سرعت، حجم و نوار پیشرفت با کنترل نرخ
│   │   ├── cleanup.py            # پاکسازی خودکار فایل‌های محلی و R2 TTL
│   │   ├── cache.py              # دیتابیس سبک SQLite برای کش و سوابق
│   │   └── __init__.py
│   │
│   ├── config.py                 # خواندن امن تنظیمات و ماسک کردن کلیدها
│   ├── logger.py                 # لاگ سیستم با فیلتر امنیتی
│   ├── main.py                   # نقطه شروع اصلی برنامه
│   └── __init__.py
│
├── downloads/                    # دایرکتوری فایلهای موقت محلی
├── data/                         # فایل پایگاه داده دیتابیس کش SQLite
├── tests/                        # آزمون‌های واحد و صحت‌سنجی
├── .env.example                  # نمونه متغیرهای محیطی
├── .gitignore                    # نادیده‌گیری فایل‌های محلی و سکرت‌ها
├── requirements.txt              # وابستگی‌های پایتون
├── Dockerfile                    # تصویر داکر همراه با FFmpeg
├── docker-compose.yml            # پیکربندی اجرای داکر (با Local Bot API اختیاری)
└── README.md                     # راهنمای جامع
```

---

## 📖 راهنمای گام‌به‌گام راه‌اندازی و استفاده

### ۱. چگونه Telegram Bot بسازم؟
1. در تلگرام به آیدی [@BotFather](https://t.me/BotFather) پیام دهید.
2. دستور `/newbot` را ارسال کنید.
3. یک نام نمایشی (Display Name) و سپس یک نام کاربری یکتا که به `bot` ختم شود (مانند `my_downloader_x_bot`) انتخاب کنید.
4. BotFather یک **HTTP API Token** به شما می‌دهد (مشابه `123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ`). این توکن را برای متغیر `BOT_TOKEN` کپی کنید.

### ۲. چگونه User ID خودم را پیدا کنم؟
1. در تلگرام به ربات رسمی [@userinfobot](https://t.me/userinfobot) یا [@raw_data_bot](https://t.me/raw_data_bot) پیام دهید.
2. یک عدد چندرقمی تحت عنوان `Id` (مثلاً `123456789`) دریافت می‌کنید.
3. این عدد را در متغیر `ALLOWED_USER_ID` قرار دهید. به این ترتیب، هیچ کاربر دیگری قادر به سوءاستفاده از سرور شما نخواهد بود.

### ۳. چگونه Cloudflare R2 را تنظیم کنم؟
Cloudflare R2 یک فضای ذخیره‌سازی سازگار با S3 است که هزینه خروجی ترافیک (Egress Fees) آن **صفر** است:
1. وارد پنل کاربری [Cloudflare Dashboard](https://dash.cloudflare.com) شوید.
2. در منوی سمت چپ، روی **R2** کلیک کنید.
3. روی **Create bucket** کلیک کرده، نامی دلخواه (مثلاً `my-downloader-temp`) وارد و باکت را بسازید.
4. وارد باکت ساخته‌شده شوید، در تب **Settings**، در صورت تمایل می‌توانید **Public Access** یا Custom Domain را فعال کنید تا لینک عمومی (`R2_PUBLIC_BASE_URL`) داشته باشید (اختیاری است، زیرا سیستم در غیاب آن از لینک موقت امن Presigned URL استفاده می‌کند).

### ۴. چگونه R2 credentials را دریافت و وارد کنم؟
1. در صفحه اصلی منوی R2، روی گزینه **Manage R2 API Tokens** در سمت راست کلیک کنید.
2. روی **Create API Token** کلیک کنید.
3. دسترسی را روی **Object Read & Write** تنظیم کرده و دکمه Create را بزنید.
4. سه مقدار نمایش داده می‌شود:
   - **Access Key ID**: برای `R2_ACCESS_KEY`
   - **Secret Access Key**: برای `R2_SECRET_KEY`
   - **Endpoint**: آدرس اتصال S3 به فرمت `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` برای `R2_ENDPOINT`.

### ۵. چگونه FFmpeg را تنظیم کنم؟
ابزار FFmpeg برای استخراج و ترکیب صدا و تصویر در yt-dlp ضروری است:
- **در اوبونتو / دبیان (سرور):**
  ```bash
  sudo apt update && sudo apt install -y ffmpeg
  ```
- **در مک (macOS):**
  ```bash
  brew install ffmpeg
  ```
- **در داکر:** به طور پیش‌فرض در `Dockerfile` قرار داده شده و نیازی به نصب دستی نیست.

### ۶. چگونه Local Telegram Bot API را اجرا کنم؟ (اختیاری)
تلگرام به طور پیش‌فرض آپلود از طریق ربات را به ۵۰ مگابایت محدود می‌کند. اگر بخواهید فایل‌های بزرگ (تا ۲ گیگابایت) را مستقیماً از طریق تلگرام بدون محدودیت ۵۰ مگابایت ارسال کنید:
1. در [my.telegram.org](https://my.telegram.org) وارد شده و یک App بسازید تا `api_id` و `api_hash` دریافت کنید.
2. در فایل `.env` مقادیر زیر را قرار دهید:
   ```env
   TELEGRAM_LOCAL_API=true
   TELEGRAM_API_BASE=http://telegram-bot-api:8081
   TELEGRAM_API_ID=your_api_id
   TELEGRAM_API_HASH=your_api_hash
   ```
3. در داکر با دستور `docker compose --profile local-api up -d` سرویس لوکال را همراه با ربات اجرا کنید.

### ۷. چگونه فایل `.env` را تنظیم کنم؟
یک کپی از فایل نمونه بسازید:
```bash
cp .env.example .env
nano .env
```
نمونه محتوای آماده:
```env
BOT_TOKEN=123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
ALLOWED_USER_ID=123456789

# سقف ارسال مستقیم فایل به مگابایت
TELEGRAM_UPLOAD_LIMIT_MB=50

# مشخصات کلودفلر R2 برای فایلهای بزرگتر از 50MB
R2_ENDPOINT=https://your-account-id.r2.cloudflarestorage.com
R2_ACCESS_KEY=your_r2_access_key
R2_SECRET_KEY=your_r2_secret_key
R2_BUCKET=my-downloader-temp
R2_PUBLIC_BASE_URL=https://pub-yourhash.r2.dev

# حداکثر دانلود همزمان
MAX_CONCURRENT_DOWNLOADS=1

# مدت نگهداری فایلهای معلق (ساعت)
FILE_TTL_HOURS=24
CACHE_ENABLED=true

TEMP_DIR=./downloads
DATA_DIR=./data
```

### ۸. چگونه ربات را با Python اجرا کنم؟
```bash
# ایجاد و فعال‌سازی محیط مجازی
python3 -m venv venv
source venv/bin/activate  # در لینوکس و مک
# venv\Scripts\activate   # در ویندوز

# نصب وابستگی‌ها
pip install -r requirements.txt

# اجرای تست‌های واحد برای اطمینان
python3 -m unittest discover tests

# شروع به کار ربات
python -m app.main
```

### ۹. چگونه ربات را با Docker اجرا کنم؟
ساده‌ترین و پایدارترین روش اجرا:
```bash
# بیلد و اجرای خودکار در پس‌زمینه
docker compose up -d --build

# مشاهده لاگ‌های زنده
docker compose logs -f bot

# متوقف‌سازی
docker compose down
```

### ۱۰. رفع خطاهای رایج (Troubleshooting)
- **خطای `Unauthorized`:** آی‌دی تلگرام شما در `ALLOWED_USER_ID` تنظیم نشده یا اشتباه است.
- **خطای `400 FloodWait`:** سیستم دارای سیستم Throttle داخلی است (حداکثر یک آپدیت در هر ۲ ثانیه). اگر این خطا رخ دهد، تلگرام به طور موقت ارسال پیام را متوقف کرده که بعد از چند ثانیه به صورت خودکار برطرف می‌شود.
- **خطای `SignatureDoesNotMatch` در R2:** ساعت سیستم سرور شما با ساعت جهانی هماهنگ نیست (`sudo ntpdate pool.ntp.org`) یا `R2_ACCESS_KEY` و `R2_SECRET_KEY` نادرست وارد شده است.
- **خطای `FFmpeg not found`:** مطمئن شوید دستور `ffmpeg -version` در ترمینال بدون خطا اجرا می‌شود.
- **خطای `File size exceeds limit`:** اگر فایل بالاتر از ۵۰ مگابایت است و R2 تنظیم نشده باشد، این خطا نمایش داده می‌شود. کلیدهای R2 را در `.env` ثبت کنید.

---

## 🛡️ بهترین روش استقرار روی سرور لینوکس (Production Deployment)

برای اطمینان از روشن ماندن همیشگی ربات روی یک سرور مجازی (Ubuntu VPS):

### روش ۱: استفاده از Docker Compose (توصیه‌شده)
با قرار دادن `restart: unless-stopped` در `docker-compose.yml`، در صورت ری‌استارت شدن سرور یا بروز کرش، کانتینر خودبه‌خود دوباره بالا می‌آید.

### روش ۲: راه‌اندازی سرویس لینوکس (Systemd Service)
اگر نمی‌خواهید از داکر استفاده کنید:
1. فایل سرویس بسازید:
   ```bash
   sudo nano /etc/systemd/system/telegram-downloader.service
   ```
2. متن زیر را وارد کنید:
   ```ini
   [Unit]
   Description=Telegram Personal Downloader Bot
   After=network.target

   [Service]
   Type=simple
   User=root
   WorkingDirectory=/opt/telegram-downloader
   EnvironmentFile=/opt/telegram-downloader/.env
   ExecStart=/opt/telegram-downloader/venv/bin/python -m app.main
   Restart=always
   RestartSec=5

   [Install]
   WantedBy=multi-user.target
   ```
3. سرویس را فعال و روشن کنید:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now telegram-downloader
   sudo systemctl status telegram-downloader
   ```

💡 **نکته تخصصی سرور برای دانلود فایل‌های ۱ گیگابایتی:**
اگر سرور شما رم کمی دارد (مثلاً ۱ یا ۲ گیگابایت)، حتماً یک حافظه Swap به میزان ۲ الی ۴ گیگابایت فعال کنید:
```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
```
سیستم به گونه‌ای مهندسی شده که کل فایل را در رم بارگذاری نمی‌کند و از طریق استریم چانک‌های ۸ مگابایتی کار می‌کند.
