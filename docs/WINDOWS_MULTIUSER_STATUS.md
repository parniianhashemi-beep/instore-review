# Windows and multi-user implementation status

The application version is recorded in package.json and shown on HOME. The Windows ICO uses the supplied SnappPay logo and contains seven sizes. Company approval is required before distributing the brand asset.

The server uses Google sign-in and signed sessions. The owner can manage access from HOME. The server checks module and operation permissions on each request. A single server process can persist access in a private file. A hosted release still needs a stable deployment and persistent storage.

A distributed release needs an approved HTTPS host reachable over ordinary internet. It must stay available when the owner's laptop is off. It requires a private persistent access file, protected credential storage, a Google sign-in configuration for that HTTPS origin, and an approved installer distribution folder. No service account credentials may be included in an installer. Contract Review transfer remains disabled.

Use the production application behind the approved HTTPS host to test coworker access. The local development setup serves only local verification.

The Windows installer runs per user, adds desktop and Start menu shortcuts, and opens the hosted app in an Edge app window. The HTTPS origin is built into the launcher, so coworkers can start from the shortcut without configuring an address. Upgrades replace the earlier shortcuts and ignore the old saved host.

The root Dockerfile prepares a single production instance. Mount durable storage writable by the container's `node` user at `/data` and put the service behind the host's HTTPS endpoint. Configure the Google OAuth client for that origin and set `GOOGLE_CLIENT_ID`, `APP_SESSION_SECRET`, `APP_ADMIN_EMAILS`, the Sheets configuration, and the release settings on the host. Use its private environment or secrets storage for the Google service account. The Docker image and installer need no credentials at build time.

To publish a Windows release:

1. Update the version in package.json and package-lock.json. Set `LONGTAIL_APP_ORIGIN` to the deployed HTTPS origin and run `npm.cmd run build:windows` from PowerShell with NSIS available on the build machine. The executable is created in `desktop/dist`.
2. Upload that version's installer to the approved Google Drive folder and grant access to authorized coworkers. Copy the file ID from its sharing link.
3. Build and run the same version of the app on the HTTPS host. Set `WINDOWS_RELEASE_VERSION` to that version and `WINDOWS_RELEASE_DRIVE_FILE_ID` to the uploaded file's ID in the host environment, then restart the host. Keep the previous installer in Drive for rollback. Roll back the host and its release configuration together if needed.

At launch, an older client displays the newer version and opens the corresponding Google Drive file page if the user chooses to download. The app window opens once client and host versions agree. Each published version needs a corresponding installer and Drive file. The installer does not contain Sheets credentials or internal data, and the release endpoint serves only a version and optional Drive link.

The installer is unsigned. The Google Drive folder has been provided. The approved host and Google sign-in configuration are needed to verify the full coworker workflow. Cross-device filter preset synchronization remains pending.
