import { describe, expect, it } from 'vitest';
import { deviceAuthorizeUrl, normalizeUserCode } from './device-login';

describe('normalizeUserCode', () => {
  it('accepts any case, with or without the dash', () => {
    expect(normalizeUserCode(' bcdf-ghjk ')).toBe('BCDFGHJK');
    expect(normalizeUserCode('BCDFGHJK')).toBe('BCDFGHJK');
  });

  it('rejects the wrong length or letters outside the alphabet', () => {
    expect(normalizeUserCode('BCDF')).toBeNull();
    expect(normalizeUserCode('AEIO-UAEI')).toBeNull();
    expect(normalizeUserCode('')).toBeNull();
  });
});

describe('deviceAuthorizeUrl', () => {
  it("sends the CLI's challenge to GitHub sign-in and back to the callback", () => {
    const url = new URL(deviceAuthorizeUrl('http://api/', 'http://web', 'challenge'));
    expect(url.pathname).toBe('/auth/v1/authorize');
    expect(url.searchParams.get('provider')).toBe('github');
    expect(url.searchParams.get('code_challenge')).toBe('challenge');
    expect(url.searchParams.get('code_challenge_method')).toBe('s256');
    expect(url.searchParams.get('redirect_to')).toBe('http://web/device/callback');
  });
});
