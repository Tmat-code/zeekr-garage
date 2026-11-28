import type { MetadataRoute } from 'next';
import { ROBOTS_DISALLOW, SITE_ORIGIN } from '@/lib/seo';

// P46: robots.txt. Alt offentligt må crawles (inkl. forummet fra dag ét,
// afklaret med Torben 28-11); konto-, stab- og formular-sider spærres.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ROBOTS_DISALLOW }],
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
