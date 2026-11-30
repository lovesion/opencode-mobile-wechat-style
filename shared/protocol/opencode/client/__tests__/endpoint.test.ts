import { describe, expect, it } from 'vitest';

import { canReachLan, connectionEndpoint, lanEndpointCandidate, withEndpoint } from '@/shared/protocol/opencode/client/endpoint';

const settings = { serverUrl: 'https://tunnel.example', username: 'opencode', password: '', directory: '' };

describe('connection endpoint resolution', () => {
  it('uses the primary URL when no endpoint override is set', () => {
    expect(connectionEndpoint(settings)).toBe('https://tunnel.example');
    expect(connectionEndpoint({ ...settings, endpointUrl: '' })).toBe('https://tunnel.example');
  });

  it('uses the probed endpoint when one is set', () => {
    expect(connectionEndpoint({ ...settings, endpointUrl: 'http://192.168.1.20:4096' })).toBe('http://192.168.1.20:4096');
  });

  it('adds and removes the runtime override without touching the identity fields', () => {
    const lan = withEndpoint(settings, 'http://192.168.1.20:4096');
    expect(lan).toEqual({ ...settings, endpointUrl: 'http://192.168.1.20:4096' });
    expect(withEndpoint(lan, undefined)).toEqual(settings);
    // Re-applying the same endpoint keeps the object stable so client caches do not churn.
    expect(withEndpoint(lan, 'http://192.168.1.20:4096')).toBe(lan);
  });

  it('only offers a LAN candidate for manual connections with a distinct address', () => {
    expect(lanEndpointCandidate(settings)).toBeUndefined();
    expect(lanEndpointCandidate({ ...settings, lanUrl: settings.serverUrl })).toBeUndefined();
    expect(lanEndpointCandidate({ ...settings, lanUrl: 'http://192.168.1.20:4096' })).toBe('http://192.168.1.20:4096');
    expect(lanEndpointCandidate({ ...settings, lanUrl: 'http://192.168.1.20:4096', connect: { controlPlaneUrl: 'https://api.opencodecloud.link', machineId: 'm', machineName: 'M', deviceId: 'd', expiresAt: '2030-01-01T00:00:00.000Z' } })).toBeUndefined();
    expect(lanEndpointCandidate({ ...settings, lanUrl: 'http://192.168.1.20:4096', oidc: { issuer: 'https://idp.example', clientId: 'cid', scopes: 'openid', tokenHeader: 'Authorization' } })).toBeUndefined();
  });

  it('only probes the LAN on local links', () => {
    expect(canReachLan('wifi')).toBe(true);
    expect(canReachLan('ethernet')).toBe(true);
    expect(canReachLan('unknown')).toBe(true);
    expect(canReachLan(undefined)).toBe(true);
    expect(canReachLan('cellular')).toBe(false);
    expect(canReachLan('none')).toBe(false);
  });
});
