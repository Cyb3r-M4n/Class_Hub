const supportedPushHosts = new Set([
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "web.push.apple.com",
]);

export function isSupportedPushEndpoint(value: string) {
  let endpoint: URL;
  try {
    endpoint = new URL(value);
  } catch {
    return false;
  }

  const hostname = endpoint.hostname.toLowerCase();
  const isWindowsPushHost = /^wns\d+(?:-[a-z0-9]+)?\.notify\.windows\.com$/.test(hostname);
  return endpoint.protocol === "https:"
    && !endpoint.username
    && !endpoint.password
    && !endpoint.port
    && (supportedPushHosts.has(hostname) || isWindowsPushHost);
}
