# Windows and multi-user implementation status

The application version is recorded in package.json and shown on HOME. The Windows ICO uses the supplied SnappPay logo and contains seven sizes. Company approval is required before distributing the brand asset.

The current server uses an environment-based allowlist and signed sessions. It does not provide centralized user management, per-user permissions, or shared state. Local development authentication must not be used as a distributed authentication solution.

A secure distributed release may use the owner's laptop as the host while it is powered on and connected to the company VPN. It requires protected credential storage, shared user and settings persistence, a trusted HTTPS hostname reachable over the VPN and Google sign-in configuration, and an approved installer distribution location. A desktop wrapper cannot provide these capabilities securely by itself. No service account credentials may be included in an installer. Contract Review transfer remains disabled.

The VPN HTTPS proxy scaffold in `scripts/vpn-https-proxy.cjs` binds only to an explicitly configured IP address and forwards to the loopback server. It needs a trusted certificate and an authorized hostname. It is not sufficient to deploy the application: authentication and authorization need to be completed and verified first. Do not expose the development server to the network.

The Windows installer runs per user, adds desktop and Start menu shortcuts, and opens the hosted app in an Edge app window. It uses the hostname saved by the user. Shortcuts can be removed through Windows Settings. Reinstalling keeps the saved hostname.

To publish a Windows release:

1. Update the version in package.json and package-lock.json and run `npm.cmd run build:windows` from PowerShell with NSIS available on the build machine. The executable is created in `desktop/dist`.
2. Upload that version's installer to the approved Google Drive folder and grant access to authorized coworkers. Copy the file ID from its sharing link.
3. Build and run the same version of the app on the VPN host. Set `WINDOWS_RELEASE_VERSION` to that version and `WINDOWS_RELEASE_DRIVE_FILE_ID` to the uploaded file's ID in the host environment, then restart the host. Keep the previous installer in Drive for rollback. Roll back the host and its release configuration together if needed.

At launch, an older client displays the newer version and opens the corresponding Google Drive file page if the user chooses to download. The app window opens once client and host versions agree. Each published version needs a corresponding installer and Drive file. The installer does not contain Sheets credentials or internal data, and the release endpoint serves only a version and optional Drive link.

The installer is unsigned. The approved Drive folder, VPN hostname, trusted certificate and Google sign-in configuration are needed to verify the full coworker workflow. User administration and individual permissions remain pending.
