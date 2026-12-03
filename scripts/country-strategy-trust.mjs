import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const stylesheet = '/assets/styles/country-strategy-trust.css';
const strip = `<div class="lh-trust country-strategy-trust" role="group" aria-label="XcellHost credentials"><div class="wrap">
  <span><b>ISO 27001</b> &amp; <b>20000-1</b> certified</span>
  <span>Microsoft <b>Gold Partner</b></span>
  <span><b>10,000+</b> customers</span>
  <span><b>Since 1999</b></span>
  <span><b>99.95% uptime SLA</b></span>
  <span><b>24×7</b> NOC + SOC</span>
</div></div>`;

function elementEnd(html, start, name) {
  const tags = new RegExp(`<\\/?${name}\\b[^>]*>`, 'gi');
  tags.lastIndex = start;
  let depth = 0;
  for (let match; (match = tags.exec(html));) {
    depth += match[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return tags.lastIndex;
  }
  throw new Error(`Unclosed ${name} element at ${start}`);
}

export function applyCountryTrustStrip(html) {
  const existing = /<div\b[^>]*class=["'][^"']*\blh-trust\b[^"']*["'][^>]*>/i.exec(html);
  if (existing) {
    html = html.slice(0, existing.index) + strip + html.slice(elementEnd(html, existing.index, 'div'));
  } else {
    const hero = /<section\b[^>]*class=["'][^"']*\bhero\b[^"']*["'][^>]*>/i.exec(html);
    if (!hero) throw new Error('Country page has no hero section');
    const end = elementEnd(html, hero.index, 'section');
    html = html.slice(0, end) + '\n' + strip + '\n' + html.slice(end);
  }
  if (!html.includes(`href="${stylesheet}"`)) {
    html = html.replace(/<\/head>/i, `<link rel="stylesheet" href="${stylesheet}">\n</head>`);
  }
  return html;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const nav = fs.readFileSync('src/app/data/nav.data.ts', 'utf8');
  const section = nav.slice(nav.indexOf('"g": "By Country"'), nav.indexOf('"g": "By Indian Govt"'));
  const slugs = new Set([...section.matchAll(/"href": "\/([^"?#]+)"/g)]
    .map(match => match[1]).filter(slug => slug.endsWith('-go-to-market-strategy')));
  let count = 0;
  for (const slug of slugs) {
    const files = [`public/imported-${slug}.html`, `public/imported-pages/${slug}.html`].filter(fs.existsSync);
    if (!files.length) throw new Error(`Missing country page: ${slug}`);
    for (const file of files) {
      const original = fs.readFileSync(file, 'utf8');
      const updated = applyCountryTrustStrip(original);
      if (updated !== original) fs.writeFileSync(file, updated, 'utf8');
      count++;
    }
  }
  console.log(`Applied shared trust strip to ${count} documents for ${slugs.size} country pages.`);
}
