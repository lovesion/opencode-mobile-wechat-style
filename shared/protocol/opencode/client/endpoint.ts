import type { OpencodeConnectionSettings } from './types';

// Transport endpoint resolution for connections that carry a same-network (LAN)
// address next to their primary/tunnel URL. The connection identity is always
// the primary `serverUrl`; only the bytes travel over the chosen endpoint, so
// switching LAN <-> tunnel never rotates the connection scope or reloads the
// session caches.

/** URL the transport should actually use: the probed LAN endpoint, or the primary URL. */
export function connectionEndpoint(settings: Pick<OpencodeConnectionSettings, 'serverUrl' | 'endpointUrl'>) {
  const endpoint = settings.endpointUrl?.trim();
  return endpoint || settings.serverUrl;
}

/** Return `settings` with a runtime endpoint override (or without one). */
export function withEndpoint(settings: OpencodeConnectionSettings, endpointUrl: string | undefined): OpencodeConnectionSettings {
  const next = endpointUrl?.trim() || undefined;
  if (next === settings.endpointUrl) return settings;
  const { endpointUrl: _previous, ...rest } = settings;
  return next ? { ...rest, endpointUrl: next } : rest;
}

/**
 * The LAN candidate worth probing for this connection, if any. Cloud Link and
 * OpenID Connect connections keep their authenticated endpoint: their
 * credentials are bound to it, so a plaintext LAN address is never substituted.
 */
export function lanEndpointCandidate(settings: Pick<OpencodeConnectionSettings, 'serverUrl' | 'lanUrl' | 'connect' | 'oidc'>) {
  if (settings.connect || settings.oidc) return undefined;
  const lanUrl = settings.lanUrl?.trim();
  if (!lanUrl || lanUrl === settings.serverUrl) return undefined;
  return lanUrl;
}

/** True when the device is on a link where a LAN endpoint can plausibly answer. */
export function canReachLan(networkType: string | undefined) {
  // Anything that is not metered/absent can be a local network: Wi-Fi, Ethernet
  // and VPN-style links. `unknown` (before the first NetInfo sample) is treated
  // as reachable so startup can prefer the LAN without waiting for the radio.
  return networkType !== 'cellular' && networkType !== 'none';
}
