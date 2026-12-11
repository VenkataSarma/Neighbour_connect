import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchMobileBuild, formatBuildDate, formatBytes } from '../mobileApp';

const responseWith = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as Response;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('fetchMobileBuild', () => {
  it('returns null when the release has not been published yet', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(responseWith({}, 404)));
    await expect(fetchMobileBuild()).resolves.toBeNull();
  });

  it('picks the .apk asset out of the release', async () => {
    const sha256 = 'a'.repeat(64);
    const fetchMock = vi.fn().mockResolvedValue(
      responseWith({
        name: 'Sahavaas 1.2.3 (Android)',
        body: `- **SHA-256:** \`${sha256}\``,
        published_at: '2026-12-08T10:00:00Z',
        assets: [
          {
            name: 'sahavaas.apk.sha256',
            size: 96,
            browser_download_url:
              'https://github.com/o/r/releases/download/mobile-latest/sahavaas.apk.sha256',
          },
          {
            name: 'sahavaas.apk',
            size: 30 * 1024 * 1024,
            browser_download_url:
              'https://github.com/o/r/releases/download/mobile-latest/sahavaas.apk',
          },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchMobileBuild()).resolves.toEqual({
      downloadUrl:
        'https://github.com/o/r/releases/download/mobile-latest/sahavaas.apk',
      fileName: 'sahavaas.apk',
      sizeBytes: 30 * 1024 * 1024,
      version: '1.2.3',
      publishedAt: '2026-12-08T10:00:00Z',
      sha256,
    });

    const [requestedUrl] = fetchMock.mock.calls[0];
    expect(String(requestedUrl)).toContain('/releases/tags/mobile-latest');
  });

  it('returns a null checksum when the release notes do not contain one', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        responseWith({
          name: 'Sahavaas 1.2.3 (Android)',
          body: 'No checksum here.',
          assets: [
            {
              name: 'sahavaas.apk',
              browser_download_url:
                'https://github.com/o/r/releases/download/mobile-latest/sahavaas.apk',
            },
          ],
        })
      )
    );

    await expect(fetchMobileBuild()).resolves.toMatchObject({
      fileName: 'sahavaas.apk',
      sha256: null,
    });
  });

  it('returns null when the release exists but has no APK asset', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        responseWith({
          name: 'Android app',
          assets: [{ name: 'source.zip', browser_download_url: 'https://example.test/s.zip' }],
        })
      )
    );
    await expect(fetchMobileBuild()).resolves.toBeNull();
  });

  it('throws when GitHub cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(responseWith({}, 500)));
    await expect(fetchMobileBuild()).rejects.toThrow('GitHub responded with 500');
  });

  it('uses VITE_MOBILE_APK_URL as-is when configured', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_MOBILE_APK_URL', 'https://cdn.test/app.apk');

    const { fetchMobileBuild: fetchWithOverride } = await import('../mobileApp');
    await expect(fetchWithOverride()).resolves.toEqual({
      downloadUrl: 'https://cdn.test/app.apk',
      fileName: 'sahavaas.apk',
      sizeBytes: null,
      version: null,
      publishedAt: null,
      sha256: null,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('formatBytes', () => {
  it('returns null when the size is unknown', () => {
    expect(formatBytes(null)).toBeNull();
    expect(formatBytes(0)).toBeNull();
  });

  it('formats megabytes and kilobytes', () => {
    expect(formatBytes(30 * 1024 * 1024)).toBe('30.0 MB');
    expect(formatBytes(512 * 1024)).toBe('512 KB');
  });
});

describe('formatBuildDate', () => {
  it('returns null for missing or invalid values', () => {
    expect(formatBuildDate(null)).toBeNull();
    expect(formatBuildDate('not-a-date')).toBeNull();
  });

  it('formats an ISO timestamp', () => {
    expect(formatBuildDate('2026-12-08T10:00:00Z')).toMatch(/Dec/);
  });
});
