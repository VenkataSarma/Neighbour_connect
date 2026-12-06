import { describe, expect, it } from 'vitest';
import { getSocketUrl, resolveAssetUrl } from '../api';

const API_BASE = 'http://localhost:5000/api/v1';

describe('getSocketUrl', () => {
  it('strips the REST prefix so Socket.IO connects to the server root', () => {
    expect(getSocketUrl()).toBe('http://localhost:5000');
  });
});

describe('resolveAssetUrl', () => {
  it('returns undefined for empty input', () => {
    expect(resolveAssetUrl()).toBeUndefined();
    expect(resolveAssetUrl(null)).toBeUndefined();
    expect(resolveAssetUrl('')).toBeUndefined();
  });

  it('leaves absolute URLs untouched', () => {
    expect(resolveAssetUrl('https://cdn.test/a.png')).toBe('https://cdn.test/a.png');
    expect(resolveAssetUrl('http://cdn.test/a.png')).toBe('http://cdn.test/a.png');
  });

  it('leaves inline data and blob URLs untouched', () => {
    expect(resolveAssetUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc');
    expect(resolveAssetUrl('blob:http://localhost/xyz')).toBe('blob:http://localhost/xyz');
  });

  it('prefixes stored API paths with the API base', () => {
    expect(resolveAssetUrl('/profile/123/photo')).toBe(`${API_BASE}/profile/123/photo`);
  });

  it('adds a missing leading slash before prefixing', () => {
    expect(resolveAssetUrl('profile/123/photo')).toBe(`${API_BASE}/profile/123/photo`);
  });
});
