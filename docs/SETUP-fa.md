# راه‌اندازی Longtail Workspace

اعضای تیم فقط فایل نصب را اجرا می‌کنند و با نام کاربری و رمز وارد می‌شوند. هیچ فایل تنظیم، آدرس سرور، یا ورود گوگل لازم نیست.

کلید حساب سرویس هرگز در گیت‌هاب، در Secretهای Actions، یا در خروجی عمومی CI قرار نمی‌گیرد. مخزن عمومی است و خروجی CI را هر کسی می‌تواند دانلود کند.

## شیت‌ها و حساب سرویس

ایمیل حساب سرویس را برنامه از خود کلید می‌خواند. کلید فعلی این است:

`longtaril-workspace@longtail-516317.iam.gserviceaccount.com`

این حساب از قبل به این فایل‌ها دسترسی Editor دارد. برنامه برای کار روزمره فقط دو شیت اول و پوشهٔ به‌روزرسانی را استفاده می‌کند:

- شیت general، شناسه `1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I`. تب‌های گزارش، online، social، و تب کاربران `_Users` اینجاست. اگر `_Users` نباشد، برنامه آن را می‌سازد.
- شیت Longtail Naming | New Fellow، شناسه `19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M`. تب New Flow و کش نام‌ها اینجاست.

شیت تاریخی `1EB3rsX3_sW_6CrVE2Tb7f0Q3Lx3sPq0SfDtU-F3jsGs` استفاده نمی‌شود.

همین حساب به این فایل‌ها هم دسترسی Editor دارد، ولی منطق فعلی برنامه به آن‌ها وابسته نیست: Online-Instore، Market Contract Status، Data-Cleaning-Collab، و In-Store - Merchant Aqusition & Contracts. هر صفحه‌گسترده یا پوشهٔ Drive دیگری که بعداً به برنامه وصل شود باید با همین ایمیل Editor شود. اعضای تیم به خود شیت دسترسی ندارند.

پوشهٔ به‌روزرسانی «Longtail Workspace - Updates» با شناسهٔ `10nDuSXs-cMWhvsSHBPWvzszZwnB0V9Qn` است. برنامه همین شناسه را مستقیم باز می‌کند و دنبال اسم پوشه نمی‌گردد. برای آزمایش می‌توان `LONGTAIL_DRIVE_FOLDER_ID` یا در اسکریپت انتشار `--folder` را گذاشت. داخل پوشه این دو فایل می‌نشیند:

- `manifest.json` با `version` و `fileName` و `sha256`
- `LongtailWorkspace-Setup-<version>.exe`

اگر Drive API در پروژهٔ گوگل خاموش باشد، پاسخ ۴۰۳ است. برنامه در این حالت بدون پیام خطا و بدون توقف به کار ادامه می‌دهد. بررسی نسخه فقط وقتی Drive روشن است انجام می‌شود.

برنامه برای شیت به `sheets.googleapis.com` و برای گرفتن توکن به `oauth2.googleapis.com` وصل می‌شود. باز شدن `docs.google.com/spreadsheets` در مرورگر، که از ایران بدون VPN دیده شده، با باز بودن همین دو آدرس یکی نیست. اگر یکی از آن‌ها قطع باشد، خود برنامه به فارسی همان آدرس را نشان می‌دهد. `script.google.com` دیگر استفاده نمی‌شود.

## ساخت نصب‌کننده روی لینوکس

خروجی CI یک zip بدون کلید به نام `longtail-keyless` است. روی اوبونتو:

```bash
sudo apt-get update && sudo apt-get install -y nsis unzip
node scripts/package-with-key.mjs \
  --artifact /path/longtail-keyless.zip \
  --key /secure/service-account.json \
  --admin-password 'رمزی که فقط شما می‌دانید' \
  --out "$HOME/Longtail-Workspace-Setup.exe"
```

خروجی همان یک فایل `Longtail-Workspace-Setup.exe` است. آن را در گیت یا در CI عمومی نگذارید. رمز ادمین کل، نام کاربری `parnian` است و فقط بار اول، اگر تب `_Users` خالی باشد، ساخته می‌شود.

فرستادن همان فایل به پوشهٔ به‌روزرسانی:

```bash
node scripts/publish-update.mjs \
  --key /secure/service-account.json \
  --installer "$HOME/Longtail-Workspace-Setup.exe" \
  --version 0.2.1
```

این دستور `LongtailWorkspace-Setup-0.2.1.exe` و `manifest.json` را در پوشهٔ `10nDuSXs-cMWhvsSHBPWvzszZwnB0V9Qn` می‌گذارد. اگر Drive API هنوز ۴۰۳ بدهد، همین دستور خطا را چاپ می‌کند و چیزی آپلود نمی‌شود. برنامهٔ نصب‌شده در همان حالت بدون پیام و بدون توقف ادامه می‌دهد.

## ریسک کلید

کلید داخل نصب‌کننده رمز شده و تکه‌تکه است و بعد از اولین اجرا روی ویندوز با DPAPI همان کاربر دوباره محافظت می‌شود. متن سادهٔ کلید روی دیسک یا در لاگ نوشته نمی‌شود. با این حال استخراج آن از فایل نصب غیرممکن نیست. به همین دلیل حساب سرویس فقط باید به همین شیت‌ها و همین پوشه Editor باشد، نه به کل گوگل‌درایو.

## کار اعضای تیم

فایل exe را باز کنند، Next را بزنند، و با نام کاربری و رمزی که شما در برنامه ساخته‌اید وارد شوند. میانبر Longtail Workspace روی دسکتاپ ساخته می‌شود.
