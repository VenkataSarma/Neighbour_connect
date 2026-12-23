import { useEffect } from 'react';

interface SeoProps {
  title: string;
  description?: string;
  path?: string;
  noindex?: boolean;
}

const SITE_URL = 'https://sahavaas.online';
const DEFAULT_TITLE = 'Sahavaas | Find Local Activities & Meet People Nearby';
const DEFAULT_DESCRIPTION =
  'Sahavaas helps you find local activities, meet people nearby, and build real friendships through shared interests. Join or host activities in your neighbourhood.';

const upsertMeta = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }
  Object.entries(attributes).forEach(([key, value]) => element!.setAttribute(key, value));
};

const upsertLink = (selector: string, attributes: Record<string, string>) => {
  let element = document.head.querySelector<HTMLLinkElement>(selector);
  if (!element) {
    element = document.createElement('link');
    document.head.appendChild(element);
  }
  Object.entries(attributes).forEach(([key, value]) => element!.setAttribute(key, value));
};

export const Seo = ({ title, description = DEFAULT_DESCRIPTION, path = '/', noindex = false }: SeoProps) => {
  useEffect(() => {
    const fullTitle = title.includes('Sahavaas') ? title : `${title} | Sahavaas`;
    const url = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
    const robots = noindex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: robots });
    upsertMeta('meta[name="googlebot"]', { name: 'googlebot', content: robots });

    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: url });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });

    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });

    upsertLink('link[rel="canonical"]', { rel: 'canonical', href: url });
  }, [title, description, path, noindex]);

  return null;
};

export const defaultSeo = { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, siteUrl: SITE_URL };
