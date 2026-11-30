# راه‌اندازی یک‌باره Longtail Workspace

این کارها را خودتان، یک‌بار، انجام می‌دهید. کلید سرویس گوگل را داخل نصب‌کننده یا گیت نگذارید.

## ۱. شیت

همان دو فایل فعلی پایگاه داده‌اند:

- مبدأ و Naming: `19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M`
- گزارش: `1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I`

به تب‌های `LW_Users` و `LW_Naming_History` در شیت مبدأ نیاز است. اسکریپت پایین، اگر نباشند، آن‌ها را می‌سازد.

## ۲. Apps Script، بدون کلید داخل برنامه

1. شیت مبدأ را باز کنید. Extensions و سپس Apps Script.
2. محتوای `apps-script/Code.gs` را جایگزین کنید.
3. در Project Settings یک Script property به نام `APP_KEY` با یک رمز طولانی تصادفی بسازید. این کلید سرویس گوگل نیست.
4. Deploy و سپس New deployment و نوع Web app. Execute as: Me. Who has access: Anyone.
5. اگر ویرایشگر اسکریپت بدون VPN باز نشد، فقط همین یک‌بار برای استقرار از VPN استفاده کنید. استفادهٔ روزانه نباید به VPN یا روشن بودن لپ‌تاپ شما وابسته باشد.
6. آدرس `/macros/s/.../exec` را بردارید.

از ایران، در سال ۲۰۲۶، بعضی شبکه‌ها `script.google.com` را مستقیم باز نمی‌کنند. اگر آدرس وب‌اپ از شبکهٔ معمولی تیم باز نشد، یک پروکسی HTTPS بیرون از ایران (مثلاً یک Worker که فقط همان آدرس را جلو ببرد) بسازید و همان را در پیکربندی بگذارید. پروکسی نباید کلید گوگل یا دادهٔ شیت را نگه دارد. میزبان Cursor یا grok.bot استفاده نشود.

## ۳. پیکربندی هر نصب

در `%LOCALAPPDATA%\Longtail Workspace\config.json`:

```json
{
  "scriptUrl": "https://script.google.com/macros/s/DEPLOYMENT_ID/exec",
  "appKey": "همان APP_KEY"
}
```

بدون این فایل، برنامه در حالت آزمایشی محلی بالا می‌آید و به شیت واقعی وصل نیست.

## ۴. به‌روزرسانی روی Drive

پوشه: https://drive.google.com/drive/folders/10nDuSXs-cMWhvsSHBPWvzszZwnB0V9Qn

فایل `release.json`:

```json
{
  "shellVersion": "1.0.0",
  "bundleVersion": "0.2.0",
  "bundleFileId": "",
  "installerFileId": "",
  "bundleSha256": ""
}
```

نسخهٔ منطق و ظاهر، فایل zip پوشهٔ برنامه است و بدون نصب دوبارهٔ پوسته عوض می‌شود. فقط اگر خود پوستهٔ ویندوز عوض شود، نصب‌کنندهٔ جدید لازم است.

ساخت نصب‌کننده روی ویندوز: `npm run build:windows` با NSIS. در گیت‌هاب، workflow به نام Windows installer همین خروجی را می‌سازد.
