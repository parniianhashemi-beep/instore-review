/** Confirmed spreadsheet IDs. The historical sheet 1EB3rsX3… is not used. */
export const GENERAL_SHEET_ID = "1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I"
export const NAMING_SHEET_ID = "19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M"
export const DRIVE_UPDATE_FOLDER_ID = "10nDuSXs-cMWhvsSHBPWvzszZwnB0V9Qn"
export const USERS_TAB = "_Users"

export function driveUpdateFolderId() {
  return String(process.env.LONGTAIL_DRIVE_FOLDER_ID || DRIVE_UPDATE_FOLDER_ID).trim()
}
