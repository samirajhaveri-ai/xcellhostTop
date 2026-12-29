const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const cache = new Map();
function load(filename) {
  if (cache.has(filename)) return cache.get(filename);
  const module = { exports: {} };
  cache.set(filename, module.exports);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  new Function('require', 'module', 'exports', source)((id) => {
    if (!id.startsWith('.')) throw new Error(`Unexpected runtime import: ${id}`);
    return load(path.resolve(path.dirname(filename), id + '.ts'));
  }, module, module.exports);
  return module.exports;
}
const { routes } = load(path.join(root, 'src/app/app.routes.ts'));
const { DIRECTORY } = load(path.join(root, 'src/app/data/directory.data.ts'));
const { MEGA_MENU } = load(path.join(root, 'src/app/data/nav.data.ts'));
const { SITE } = load(path.join(root, 'src/app/data/site.data.ts'));
const { CASE_STUDIES } = load(path.join(root, 'src/app/data/case-studies.data.ts'));
const { PRODUCT_COMPARISONS } = load(path.join(root, 'src/app/data/product-comparisons.data.ts'));
const { SITE_TOOLS } = load(path.join(root, 'src/app/data/tools.data.ts'));
const { CHECKLISTS } = load(path.join(root, 'src/app/data/checklists.data.ts'));
const { PRODUCT_DATASHEETS } = load(path.join(root, 'src/app/data/product-datasheets.data.ts'));
const slugify = name => {
  const normalized = name.toLowerCase().trim();
  if (normalized === 'erpnext hosting') return 'erp-next-hosting';
  if (normalized === 'xcellsoc') return 'soc-as-a-services';
  if (normalized === 'unified security & compliance intelligence platform') return 'unified-security-&-compliance-intelligence-platform';
  return normalized.replace(/&/g, 'and').replace(/[().,/]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
};
const paths = new Set();
const concreteRoutes = new Map();
const titles = new Map();
const lastModified = new Map();
const excludedFromSitemap = pathname => /^(?:under-construction(?:\/|$)|no-data(?:\/|$)|404(?:\/|$))/.test(pathname);
const plainText = value => value
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&apos;|&#39;/gi, "'")
  .replace(/&nbsp;/gi, ' ')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/\s+/g, ' ')
  .trim();
const humanize = pathname => {
  if (!pathname) return 'XcellHost Home';
  return pathname.split('/').filter(Boolean).at(-1).split('-')
    .filter(Boolean).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
};
const headingForRoute = route => {
  if (typeof route.loadComponent !== 'function') return '';
  const loader = String(route.loadComponent);
  const importPath = loader.match(/(?:require|import)\(['"](.+?)['"]\)/)?.[1];
  if (!importPath) return '';
  const componentPath = path.resolve(path.dirname(path.join(root, 'src/app/app.routes.ts')), importPath + '.ts');
  if (!fs.existsSync(componentPath)) return '';
  const component = fs.readFileSync(componentPath, 'utf8');
  const templateUrl = component.match(/templateUrl\s*:\s*['"](.+?)['"]/)?.[1];
  let template = '';
  if (templateUrl) {
    const templatePath = path.resolve(path.dirname(componentPath), templateUrl);
    if (fs.existsSync(templatePath)) template = fs.readFileSync(templatePath, 'utf8');
  } else {
    template = component.match(/template\s*:\s*`([\s\S]*?)`/)?.[1] ?? '';
  }
  const headings = [...template.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)]
    .map(match => match[1])
    .filter(value => !/{{|\[innerHTML\]/.test(value))
    .map(plainText)
    .filter(Boolean);
  return headings.length === 1 ? headings[0] : '';
};
for (const route of routes) {
  if (route.path.includes(':') || route.path.includes('*')) continue;
  if (!concreteRoutes.has(route.path)) concreteRoutes.set(route.path, route);
}
for (const [pathname, route] of concreteRoutes) {
  if (route.redirectTo === undefined && !excludedFromSitemap(pathname) && !/checkout|signup-success|login|signup/.test(pathname)) {
    paths.add(pathname);
    const routeTitle = route.data?.searchTitle ?? route.data?.title ??
      (typeof route.title === 'string' ? route.title.replace(/\s*\|\s*XcellHost.*$/i, '') : '');
    titles.set(pathname, headingForRoute(route) || routeTitle || humanize(pathname));
  }
}
const products = [...DIRECTORY.map(entry => entry.name)];
for (const menu of MEGA_MENU) {
  if (menu.label === 'Insights' || menu.label === 'Company') continue;
  for (const tab of menu.tabs) for (const group of tab.groups) for (const item of group.items) products.push(item.title);
}
for (const name of products) {
  const slug = slugify(name);
  if (slug && !excludedFromSitemap(slug) && !concreteRoutes.has(slug)) {
    paths.add(slug);
    if (!titles.has(slug)) titles.set(slug, name);
  }
}
for (const study of CASE_STUDIES) {
  const pathname = `case-studies/${study.id}`;
  paths.add(pathname);
  titles.set(pathname, study.headline || study.summary || `Case Study: ${study.id}`);
}
for (const comparison of PRODUCT_COMPARISONS) {
  const detailSlug = comparison.detailSlug ?? `${slugify(comparison.left)}-vs-${slugify(comparison.right)}`;
  const pathname = `compare-products/${detailSlug}`;
  paths.add(pathname);
  titles.set(pathname, comparison.title ?? `${comparison.leftLabel ?? comparison.left} vs ${comparison.rightLabel ?? comparison.right}`);
}
for (const tool of SITE_TOOLS) {
  const pathname = `tools/${tool.id}`;
  paths.add(pathname);
  titles.set(pathname, tool.name + ' | XcellHost Tools');
}
for (const item of CHECKLISTS) {
  const pathname = `checklists/${item.slug}`;
  paths.add(pathname);
  titles.set(pathname, item.title + ' | XcellHost');
  lastModified.set(pathname, item.date);
}
for (const item of PRODUCT_DATASHEETS) {
  const pathname = `datasheets/${item.slug}`;
  paths.add(pathname);
  titles.set(pathname, `${item.productName} Datasheet | XcellHost`);
}
const cmsSnapshotPath = path.join(root, 'public/sitemap-cms-pages.json');
if (fs.existsSync(cmsSnapshotPath)) {
  const snapshot = JSON.parse(fs.readFileSync(cmsSnapshotPath, 'utf8'));
  for (const page of snapshot.pages ?? []) {
    const pathname = String(page.path ?? '').replace(/^\/+|\/+$/g, '');
    if (!pathname || excludedFromSitemap(pathname)) continue;
    paths.add(pathname);
    titles.set(pathname, page.title || humanize(pathname));
    if (page.lastModified && /^\d{4}-\d{2}-\d{2}/.test(page.lastModified)) {
      lastModified.set(pathname, page.lastModified.slice(0, 10));
    }
  }
}
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const origin = SITE.siteUrl.replace(/\/$/, '');
const urls = [...paths].filter(p => !concreteRoutes.get(p)?.data?.robots?.split(/\s*,\s*/).includes('noindex')).sort().map(p => {
  const modified = lastModified.get(p);
  return `  <url><loc>${escape(origin + '/' + (p ? p + '/' : ''))}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}</url>`;
});
fs.writeFileSync(path.join(root, 'public/sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
const sitemapTitles = Object.fromEntries([...paths].sort().map(pathname => [
  '/' + (pathname ? pathname.replace(/\/$/, '') : ''),
  titles.get(pathname) || humanize(pathname),
]));
fs.writeFileSync(path.join(root, 'public/sitemap-pages.json'), JSON.stringify(sitemapTitles, null, 2) + '\n');
console.log(`Generated sitemap with ${urls.length} public routes.`);
