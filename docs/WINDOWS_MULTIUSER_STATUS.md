# Windows and multi-user implementation status

The application version is recorded in package.json and shown on HOME. The Windows ICO uses the supplied SnappPay logo and contains seven sizes. Company approval is required before distributing the brand asset.

The current server uses an environment-based allowlist and signed sessions. It does not provide centralized user management, per-user permissions, or shared state. Local development authentication must not be used as a distributed authentication solution.

A secure distributed release requires an approved always-available shared application host, protected credential storage, shared user and settings persistence, a trusted public HTTPS origin and Google sign-in configuration, and an approved installer distribution location. A desktop wrapper cannot provide these capabilities securely by itself. No service account credentials may be included in an installer. Contract Review transfer remains disabled.

Installer packaging, permission enforcement, user administration, shared session handling, updates and rollback remain pending these architectural prerequisites. Version 0.1.0 identifies the current application baseline; it is not a Windows release.
