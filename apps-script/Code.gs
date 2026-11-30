var PROPS = PropertiesService.getScriptProperties();
function json(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.appKey !== PROPS.getProperty("APP_KEY")) return json({ ok: false, error: "کلید برنامه پذیرفته نشد.", status: 401 });
    if (body.action === "sheets") return json({ ok: true, status: 200, body: sheets(body) });
    if (body.action === "release") return json({ ok: true, release: release() });
    return json({ ok: false, error: "عملیات ناشناخته است.", status: 400 });
  } catch (error) {
    return json({ ok: false, error: String(error.message || error).slice(0, 300), status: 500 });
  }
}
function sheets(body) {
  var url = String(body.url || "");
  if (url.indexOf("https://sheets.googleapis.com/v4/spreadsheets/") !== 0) throw new Error("فقط Sheets API مجاز است.");
  var id = url.split("/spreadsheets/")[1].split(/[/?]/)[0];
  var allowed = {
    "19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M": true,
    "1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I": true
  };
  var extra = String(PROPS.getProperty("EXTRA_SHEET_IDS") || "");
  if (!allowed[id] && extra.indexOf(id) < 0) throw new Error("این شیت در برنامه ثبت نشده است.");
  var response = UrlFetchApp.fetch(url, {
    method: body.method || "GET",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken() },
    payload: body.body ? JSON.stringify(body.body) : undefined,
    muteHttpExceptions: true
  });
  return JSON.parse(response.getContentText() || "{}");
}
function release() {
  var folder = DriveApp.getFolderById(PROPS.getProperty("DRIVE_FOLDER_ID") || "10nDuSXs-cMWhvsSHBPWvzszZwnB0V9Qn");
  var files = folder.getFilesByName("release.json");
  if (!files.hasNext()) return null;
  return JSON.parse(files.next().getBlob().getDataAsString());
}
