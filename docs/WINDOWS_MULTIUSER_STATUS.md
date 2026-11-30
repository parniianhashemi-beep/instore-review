# Windows and multi-user implementation status

The application version is recorded in package.json and shown on HOME. The Windows ICO uses the supplied SnappPay logo and contains seven sizes. Company approval is required before distributing the brand asset.

The current server uses an environment-based allowlist and signed sessions. It does not provide centralized user management, per-user permissions, or shared state. Local development authentication must not be used as a distributed authentication solution.

A secure distributed release may use the owner's laptop as the host while it is powered on and connected to the company VPN. It requires protected credential storage, shared user and settings persistence, a trusted HTTPS hostname reachable over the VPN and Google sign-in configuration, and an approved installer distribution location. A desktop wrapper cannot provide these capabilities securely by itself. No service account credentials may be included in an installer. Contract Review transfer remains disabled.

The VPN HTTPS proxy scaffold in `scripts/vpn-https-proxy.cjs` binds only to an explicitly configured IP address and forwards to the loopback server. It needs a trusted certificate and an authorized hostname. It is not sufficient to deploy the application: authentication and authorization need to be completed and verified first. Do not expose the development server to the network.

Installer packaging, permission enforcement, user administration, shared session handling, updates and rollback remain pending these architectural prerequisites. Version 0.1.0 identifies the current application baseline; it is not a Windows release.
