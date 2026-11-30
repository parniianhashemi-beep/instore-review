# Windows installer

End users get one setup exe. They double-click, choose Next, and sign in with a username and password. The Google service-account key is not in the git repo, not in GitHub Actions, and not in the public CI artifact.

CI uploads `longtail-keyless.zip` (launcher, node.exe, app files, NSIS script). On Ubuntu, `node scripts/package-with-key.mjs` encrypts a local `service-account.json` into that bundle and writes `Longtail-Workspace-Setup.exe`. Do not commit or attach that exe to the public repository.

The installed app reads `client_email` from the baked key. The current key is `longtaril-workspace@longtail-516317.iam.gserviceaccount.com`. It is Editor on the general sheet `1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I` and the naming sheet `19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M`. Users and permissions are stored in the general sheet tab `_Users`. Updates use Drive folder `10nDuSXs-cMWhvsSHBPWvzszZwnB0V9Qn` (`LONGTAIL_DRIVE_FOLDER_ID` overrides it). A Drive API 403 does not stop the app.

Demo sign-in exists only with `LONGTAIL_MOCK=1`: `parnian` / `parnian`, `sara` / `sara`, `reza` / `reza`.
