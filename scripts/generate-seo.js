import assert from 'node:assert/strict';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const origin = 'https://uuord.nijidakku.cc';

// Update these dates when the page's main content or data changes.
const lastModifiedByPage = new Map([
  ['clear-histories.html', '2026-11-30'],
  ['comp.html', '2026-11-30'],
  ['comp_tree.html', '2026-11-30'],
  ['disclaimer.html', '2026-12-23'],
  ['downloads.html', '2026-12-23'],
  ['index.html', '2026-12-23'],
  ['lookup.html', '2026-11-30'],
  ['navigation.html', '2026-11-10'],
  ['patch-notes.html', '2026-11-10'],
  ['recommend.html', '2026-11-30'],
  ['tips.html', '2026-12-23'],
  ['tree.html', '2026-11-30'],
]);

const pages = [];
const titles = new Set();
const descriptions = new Set();
for (const file of (await readdir('dist')).filter((name) => name.endsWith('.html')).sort()) {
  const html = await readFile(`dist/${file}`, 'utf8');
  if (/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html) ||
      file.startsWith('google')) continue;
  const expected = `${origin}/${file === 'index.html' ? '' : file}`;
  const canonical = html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/i)?.[1];
  assert.equal(canonical, expected, `${file}: incorrect canonical`);
  assert(html.includes(`<meta property="og:url" content="${expected}">`), `${file}: incorrect og:url`);
  const title = html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1];
  const description = html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]+)"/i)?.[1];
  assert(title && !titles.has(title), `${file}: missing/duplicate title`);
  assert(description && !descriptions.has(description), `${file}: missing/duplicate description`);
  titles.add(title);
  descriptions.add(description);
  assert(html.includes('class="static-nav"'), `${file}: missing static navigation`);
  pages.push({ file, url: canonical });
}
assert(pages.some(({ url }) => url === `${origin}/`), 'Missing homepage');
assert(!pages.some(({ url }) => url === `${origin}/maintenance.html`), 'Maintenance must stay noindex');
const robots = await readFile('dist/robots.txt', 'utf8');
assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`), 'Incorrect robots sitemap URL');
assert(!/^Disallow:\s*\/\s*$/m.test(robots), 'robots.txt blocks the site');
const sitemapEntries = pages.map(({ file, url }) => {
  const lastModified = lastModifiedByPage.get(file);
  const lines = ['  <url>', `    <loc>${url}</loc>`];

  if (lastModified) {
    lines.push(`    <lastmod>${lastModified}</lastmod>`);
  }

  lines.push('  </url>');
  return lines.join('\n');
});

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapEntries,
  '</urlset>',
  '',
].join('\n');
await writeFile('dist/sitemap.xml', sitemap);
console.log(`SEO verified: ${pages.length} canonical pages; sitemap generated.`);
