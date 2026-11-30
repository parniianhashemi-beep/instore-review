# Windows installer

End users get one setup exe. They double-click, choose Next, and sign in with a username and password. The Google service-account key is not in the git repo, not in GitHub Actions, and not in the public CI artifact.

CI uploads `longtail-keyless.zip` (launcher, node.exe, app files, NSIS script). On Ubuntu, `node scripts/package-with-key.mjs` encrypts a local `service-account.json` into that bundle and writes `Longtail-Workspace-Setup.exe`. Do not commit or attach that exe to the public repository.

The service account `general-service-account@turing-clock-510312-s9.iam.gserviceaccount.com` is Editor on the general sheet `1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I` and the naming sheet `19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M`. Users and permissions are stored in the general sheet tab `_Users`. Update files live in the Drive folder named `longtail workspace-update`. A Drive API 403 does not stop the app.

Demo sign-in exists only with `LONGTAIL_MOCK=1`: `parnian` / `parnian`, `sara` / `sara`, `reza` / `reza`.
