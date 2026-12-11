/**
 * Where the Android build lives.
 *
 * APKs are published to a GitHub Release by the "Android APK" workflow
 * (.github/workflows/android-apk.yml). The repository is public, so the release
 * asset can be downloaded by anyone and the URL stays the same between builds —
 * the website can link straight to it without re-deploying.
 *
 * Everything below can be overridden at build time with VITE_MOBILE_REPO,
 * VITE_MOBILE_RELEASE_TAG or VITE_MOBILE_APK_URL (e.g. if you later host the
 * APK on Netlify or a CDN instead).
 */
const env = import.meta.env;

export const MOBILE_REPO =
  env.VITE_MOBILE_REPO?.trim() || 'VenkataSarma/Neighbour_connect';
export const MOBILE_RELEASE_TAG =
  env.VITE_MOBILE_RELEASE_TAG?.trim() || 'mobile-latest';

export const MOBILE_APK_FILE_NAME = 'sahavaas.apk';

/** Stable direct link used when the GitHub API can't be reached. */
export const FALLBACK_APK_URL = `https://github.com/${MOBILE_REPO}/releases/download/${MOBILE_RELEASE_TAG}/${MOBILE_APK_FILE_NAME}`;

export const MOBILE_RELEASES_URL = `https://github.com/${MOBILE_REPO}/releases/tag/${MOBILE_RELEASE_TAG}`;
export const MOBILE_WORKFLOW_URL = `https://github.com/${MOBILE_REPO}/actions/workflows/android-apk.yml`;

export interface MobileBuild {
  downloadUrl: string;
  fileName: string;
  sizeBytes: number | null;
  version: string | null;
  publishedAt: string | null;
  /** Checksum printed by the release workflow, so users can verify the file. */
  sha256: string | null;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
  updated_at?: string;
}

interface GitHubRelease {
  name?: string | null;
  body?: string | null;
  published_at?: string | null;
  assets?: GitHubReleaseAsset[];
}

const API_URL = `https://api.github.com/repos/${MOBILE_REPO}/releases/tags/${MOBILE_RELEASE_TAG}`;

const extractVersion = (release: GitHubRelease): string | null => {
  const match = (release.name ?? '').match(/v?(\d+\.\d+\.\d+)/);
  return match ? match[1] : null;
};

/** The workflow writes `- **SHA-256:** \`<hash>\`` into the release notes. */
const extractSha256 = (release: GitHubRelease): string | null => {
  const match = (release.body ?? '').match(/SHA-256[^\n]*?([a-f0-9]{64})/i);
  return match ? match[1].toLowerCase() : null;
};

/**
 * Resolve the latest Android build.
 * Returns null when the release (or an .apk inside it) does not exist yet.
 */
export const fetchMobileBuild = async (): Promise<MobileBuild | null> => {
  const overrideUrl = env.VITE_MOBILE_APK_URL?.trim();
  if (overrideUrl) {
    return {
      downloadUrl: overrideUrl,
      fileName: MOBILE_APK_FILE_NAME,
      sizeBytes: null,
      version: null,
      publishedAt: null,
      sha256: null,
    };
  }

  const response = await fetch(API_URL, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  // 404 simply means no build has been published yet.
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`GitHub responded with ${response.status}`);
  }

  const release = (await response.json()) as GitHubRelease;
  const asset = (release.assets ?? []).find(
    (item) =>
      typeof item.name === 'string' && item.name.toLowerCase().endsWith('.apk')
  );

  if (!asset?.browser_download_url) return null;

  return {
    downloadUrl: asset.browser_download_url,
    fileName: asset.name ?? MOBILE_APK_FILE_NAME,
    sizeBytes: typeof asset.size === 'number' ? asset.size : null,
    version: extractVersion(release),
    publishedAt: release.published_at ?? asset.updated_at ?? null,
    sha256: extractSha256(release),
  };
};

export const formatBytes = (bytes: number | null): string | null => {
  if (!bytes || bytes <= 0) return null;
  const megabytes = bytes / (1024 * 1024);
  if (megabytes >= 1) return `${megabytes.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const formatBuildDate = (value: string | null): string | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
};
