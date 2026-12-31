import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://voxora.local';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/docs', '/live/'],
      disallow: ['/app/', '/room/', '/auth/', '/settings/'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
