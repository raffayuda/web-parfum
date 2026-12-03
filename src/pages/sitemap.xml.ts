import type { APIRoute } from 'astro';
import { prisma } from '../../server/src/db';
import { fragrances as staticFragrances } from '../data/fragrances';
import { isMembershipFeatureEnabled } from '../lib/storeSettings';
import { isScentFinderEnabled } from '../lib/scentFinder';

export const prerender = false;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site, url }) => {
  const baseUrl = (site ? site.toString() : `${url.protocol}//${url.host}`).replace(/\/$/, '');
  const nowIso = new Date().toISOString();

  let membershipEnabled = true;
  let scentFinderEnabled = true;
  try {
    const settingsPage = await prisma.page.findUnique({
      where: { slug: 'site-settings' },
      include: { sections: true },
    });
    if (settingsPage?.sections?.[0]?.contentData) {
      const content = settingsPage.sections[0].contentData as any;
      membershipEnabled = isMembershipFeatureEnabled(content);
      scentFinderEnabled = isScentFinderEnabled(content);
    }
  } catch {}

  const staticRoutes = [
    { path: '/', changefreq: 'weekly', priority: '1.0', lastmod: nowIso },
    { path: '/collection/', changefreq: 'weekly', priority: '0.9', lastmod: nowIso },
    ...(scentFinderEnabled
      ? [{ path: '/find/', changefreq: 'monthly', priority: '0.8', lastmod: nowIso }]
      : []),
    { path: '/about/', changefreq: 'monthly', priority: '0.7', lastmod: nowIso },
    { path: '/gallery/', changefreq: 'weekly', priority: '0.7', lastmod: nowIso },
    ...(membershipEnabled
      ? [{ path: '/member/', changefreq: 'monthly', priority: '0.7', lastmod: nowIso }]
      : []),
    { path: '/contact/', changefreq: 'monthly', priority: '0.7', lastmod: nowIso },
  ];

  let productEntries: Array<{ path: string; changefreq: string; priority: string; lastmod: string }> = [];

  try {
    const dbPerfumes = await prisma.fragrance.findMany({
      select: { slug: true, updatedAt: true },
      orderBy: { edition: 'asc' },
    });

    if (dbPerfumes.length > 0) {
      productEntries = dbPerfumes.map((p) => ({
        path: `/collection/${p.slug}/`,
        changefreq: 'weekly',
        priority: '0.9',
        lastmod: p.updatedAt ? p.updatedAt.toISOString() : nowIso,
      }));
    }
  } catch {}

  if (productEntries.length === 0) {
    productEntries = staticFragrances.map((f) => ({
      path: `/collection/${f.slug}/`,
      changefreq: 'weekly',
      priority: '0.9',
      lastmod: nowIso,
    }));
  }

  const allUrls = [...staticRoutes, ...productEntries];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(`${baseUrl}${entry.path}`)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
