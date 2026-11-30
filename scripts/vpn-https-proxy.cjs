// TLS entry point for a future VPN deployment. The application remains on loopback.
const https = require('node:https');
const http = require('node:http');
const fs = require('node:fs');
const net = require('node:net');

const { VPN_BIND_ADDRESS: address, VPN_PUBLIC_HOST: hostname, VPN_TLS_CERT: certPath,
  VPN_TLS_KEY: keyPath, VPN_HTTPS_PORT: portValue = '443' } = process.env;
const port = Number(portValue);
if (!net.isIP(address || '') || address === '0.0.0.0' || address === '::' || !hostname ||
    !/^[a-z0-9.-]+$/i.test(hostname) || !certPath || !keyPath ||
    !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Configure a specific VPN bind IP, HTTPS hostname, TLS certificate and key, and valid port.');
}
const expectedHost = `${hostname.toLowerCase()}${port === 443 ? '' : ':' + port}`;
const server = https.createServer({ cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath), minVersion: 'TLSv1.2' }, (req, res) => {
  if (String(req.headers.host || '').toLowerCase() !== expectedHost) {
    res.writeHead(421).end();
    return;
  }
  const headers = { ...req.headers, host: expectedHost, 'x-forwarded-host': expectedHost, 'x-forwarded-proto': 'https' };
  delete headers['forwarded'];
  delete headers['x-forwarded-for'];
  const upstream = http.request({ hostname: '127.0.0.1', port: 3000, method: req.method, path: req.url, headers }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.on('aborted', () => upstream.destroy());
  req.pipe(upstream);
});
server.listen(port, address, () => console.log(`HTTPS VPN proxy listening on ${address}:${port}`));
