/* Export the current website inventory without changing application data or its sitemap.
 * Usage: node scripts/export-website-pages.cjs [--refresh-cms]
 * Output: public/downloads/website-pages/ (Google Sheets compatible XLSX + UTF-8 CSV).
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { zipSync, strToU8, unzipSync } = require('fflate');
const parse5 = require('parse5');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'public/downloads/website-pages');
const cache = new Map();
const angular = {
  Injectable: () => target => target,
  computed: fn => fn,
  signal: value => Object.assign(() => value, { set: next => { value = next; } }),
};
function load(filename) {
  filename = path.resolve(root, filename);
  if (cache.has(filename)) return cache.get(filename).exports;
  const module = { exports: {} };
  cache.set(filename, module);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, experimentalDecorators: true },
  }).outputText;
  new Function('require', 'module', 'exports', source)(id => {
    if (id === '@angular/core') return angular;
    if (!id.startsWith('.')) throw new Error(`Unexpected runtime import in inventory: ${id}`);
    return load(path.resolve(path.dirname(filename), id + '.ts'));
  }, module, module.exports);
  return module.exports;
}
function readConstant(file, name) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
  for (const statement of source.statements) if (ts.isVariableStatement(statement)) {
    const declaration = statement.declarationList.declarations.find(item => item.name.getText(source) === name);
    if (declaration?.initializer) {
      const code = ts.transpileModule(`module.exports = ${declaration.initializer.getText(source)};`, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
      }).outputText;
      const module = { exports: {} };
      new Function('module', code)(module);
      return module.exports;
    }
  }
  throw new Error(`Missing inventory source: ${name}`);
}
function sitemapInMemory() {
  const written = new Map();
  const filename = path.join(root, 'scripts/generate-sitemap.js');
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    __dirname: path.dirname(filename),
    require: id => id === 'node:fs' ? { ...fs, writeFileSync: (name, value) => written.set(path.basename(name), value) } : require(id),
    console: { log() {} }, URL, URLSearchParams,
  }, { filename });
  return JSON.parse(written.get('sitemap-pages.json'));
}
const { routes } = load('src/app/app.routes.ts');
const { MEGA_MENU } = load('src/app/data/nav.data.ts');
const { DIRECTORY, DIRECTORY_CATEGORIES } = load('src/app/data/directory.data.ts');
const { SITE, SIMPLE_PAGES } = load('src/app/data/site.data.ts');
const { CatalogService, slugify } = load('src/app/core/catalog.service.ts');
const { menuItemLink } = load('src/app/core/menu-link.ts');
const { TOOL_CATEGORIES } = load('src/app/data/tools.data.ts');
const { COMPANY_PAGES } = load('src/app/data/company.data.ts');
const { CASE_STUDIES } = load('src/app/data/case-studies.data.ts');
const { CHECKLISTS } = load('src/app/data/checklists.data.ts');
const { PRODUCT_DATASHEETS } = load('src/app/data/product-datasheets.data.ts');
const { PRODUCT_COMPARISONS } = load('src/app/data/product-comparisons.data.ts');
const { PAGE_SEO } = load('src/app/data/page-seo.data.ts');
const catalog = new CatalogService();
const origin = SITE.siteUrl.replace(/\/$/, '');
const localOrigin = 'http://localhost:4200';
const clean = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/\s+/g, ' ').trim();
const pagePath = value => '/' + String(value ?? '').replace(/^\/+|\/+$/g, '');
const humanize = value => clean(value).replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()).replace(/\b(?:Ai|Aws|Gcp|Api|Gpu|Vps|Smb|Ssh|Dns|Ssl|Pki|Dlp|Dpdp|Dpdpa|Saas|Erp|Sso|Mfa|Soc|Siem|Rag|Llm|Vm|Vdi|Cms|Url|Qr|Bfsi|Noc|Ot|It|Sap|Hsm|Cdn|Sql)\b/g, word => word.toUpperCase());
const isGenericLabel = value => /^(?:(?:read|learn|view|see|find out|show) (?:more|all)|explore|next|previous|back|start|configure|buy(?: now)?|download(?: now)?|contact us|let.s talk|talk to an expert|request (?:a )?(?:quote|demo|callback)|home|back to home|proceed to checkout|try (?:it )?(?:free|now)|get started)$/i.test(value);
function displayName(value, key) {
  let label = clean(value).replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s*[→↗›»←]+\s*$/u, '').trim();
  if (!label || label.length > 180 || /\{\{|\$\{|[₹$]\s*[\d,]+/.test(label) || isGenericLabel(label)) label = humanize(key.split('/').pop()) || 'Home';
  return label;
}
const sortText = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const concrete = new Map();
for (const route of routes) if (!/[:*]/.test(route.path) && !concrete.has(pagePath(route.path))) concrete.set(pagePath(route.path), route);
function destination(url) {
  if (!url || /^(?:mailto:|tel:|javascript:|#)/i.test(url)) return null;
  try {
    const parsed = new URL(url, origin);
    if (!/^https?:$/.test(parsed.protocol)) return null;
    if (['xcellhost.cloud', 'www.xcellhost.cloud', 'localhost'].includes(parsed.hostname)) return { internal: true, path: pagePath(decodeURI(parsed.pathname)), url: parsed.href };
    return { internal: false, url: parsed.href };
  } catch { return null; }
}
function resolve(value) {
  let current = pagePath(value);
  const visited = new Set();
  while (concrete.get(current)?.redirectTo !== undefined) {
    if (visited.has(current)) throw new Error(`Redirect cycle: ${current}`);
    visited.add(current);
    const redirect = concrete.get(current).redirectTo;
    const target = typeof redirect === 'string' ? redirect : redirect({ queryParams: {}, fragment: null, params: {}, data: {}, url: [] });
    if (typeof target !== 'string') return current;
    const next = destination(target);
    if (!next?.internal) return target;
    current = next.path;
  }
  return current;
}
const pages = new Map();
const placements = [];
const external = [];
const notes = [];
const coverageSources = new Map();
function eligiblePage(url) {
  const dest = destination(url);
  if (!dest?.internal || /[\s{}<>:*]/.test(dest.path) || /\$|%7[bBdD]/i.test(dest.path)) return null;
  if (/^\/(?:api|assets|downloads|feeds)(?:\/|$)/i.test(dest.path) || dest.path === '/404') return null;
  if (/\.[a-z0-9]{1,8}$/i.test(dest.path)) return null;
  return dest;
}
function trackSource(source, pathname) {
  if (!coverageSources.has(source)) coverageSources.set(source, new Set());
  coverageSources.get(source).add(pathname);
}
function addPage(url, name, category = '', subcategory = '', group = '', source = '', rank = 0, type = '') {
  const dest = destination(url);
  if (!dest?.internal) return null;
  const key = resolve(dest.path);
  if (!key.startsWith('/')) return null;
  if (key === '/404' || /^(?:\/api|\/assets|\/downloads)(?:\/|$)/.test(key) || /\.(?:pdf|zip|jpe?g|png|svg|css|js|php|xml|txt)$/i.test(key)) return null;
  if (!pages.has(key)) pages.set(key, { path: key, name: displayName(name, key), nameRank: -1, category: '', subcategory: '', group: '', rank: -1, sources: new Set(), placements: new Set(), names: new Set(), type: '' });
  const item = pages.get(key);
  const label = displayName(name, key);
  if (label) item.names.add(label);
  if (name && rank > item.nameRank) { item.name = label; item.nameRank = rank; }
  if (source) item.sources.add(source);
  if (category && rank > item.rank) Object.assign(item, { category, subcategory, group, rank });
  if (type) item.type = type;
  return item;
}
function recordDiscovered(url, name, source, category = '', subcategory = '') {
  const dest = eligiblePage(url);
  if (!dest) return;
  const existing = pages.get(resolve(dest.path));
  const sourceLink = source.startsWith('Source links:') || source === 'Published homepage navigation';
  const fallback = storedTitles[dest.path] || allTitles[dest.path] || humanize(dest.path.split('/').pop()) || 'Home';
  let label = name || fallback;
  if (sourceLink) {
    // An anchor can contain an entire sales card. It is evidence of the URL,
    // but its price, description and CTA must not replace a page's actual name.
    label = existing?.name || (/^.{1,90}$/u.test(clean(name)) && !/[₹$]|\b(?:explore|learn more|view|per month|on quote)\b/i.test(clean(name)) ? name : fallback);
  }
  const item = addPage(dest.path, label, category, subcategory, '', source, sourceLink ? 5 : 15);
  if (item) trackSource(source, dest.path);
}
function scanMarkup(markup, source) {
  const doc = parse5.parseFragment(markup);
  const text = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(text).join(' ');
  function heading(node) {
    if (/^h[1-6]$/.test(node.tagName || '')) return clean(text(node));
    for (const child of node.childNodes || []) { const found = heading(child); if (found) return found; }
    return '';
  }
  function title(node) {
    if (node.tagName && (node.tagName === 'strong' || node.attrs?.some(attr => attr.name === 'class' && /(?:^|[-\s])(?:title|name)(?:[-\s]|$)/.test(attr.value)))) return clean(text(node));
    for (const child of node.childNodes || []) { const found = title(child); if (found) return found; }
    return '';
  }
  function visit(node) {
    if (node.tagName === 'a') {
      const attrs = Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]));
      const url = attrs.routerlink || attrs.href;
      if (url && !/[{}]/.test(url) && (/^\/(?!\/)/.test(url) || /^https?:\/\//.test(url))) recordDiscovered(url, heading(node) || title(node) || attrs['aria-label'] || text(node), source);
    }
    for (const child of node.childNodes || []) visit(child);
  }
  visit(doc);
}
function scanSourceFiles() {
  let count = 0;
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!['assets', 'downloads', 'api', 'feeds'].includes(entry.name)) walk(file);
      } else if (/\.(?:html|ts)$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name)) {
        const content = fs.readFileSync(file, 'utf8');
        const source = 'Source links: ' + path.relative(root, file).replace(/\\/g, '/');
        count++;
        if (entry.name.endsWith('.html')) scanMarkup(content, source);
        else {
          const ast = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
          function visit(node) {
            if (ts.isStringLiteralLike(node) && /<a\b/i.test(node.text)) scanMarkup(node.text, source);
            if (ts.isPropertyAssignment(node) && /^(?:href|link|url|routerLink)$/.test(node.name.getText(ast).replace(/['"]/g, '')) && ts.isStringLiteralLike(node.initializer)) {
              let name = '';
              if (ts.isObjectLiteralExpression(node.parent)) {
                const label = node.parent.properties.find(prop => ts.isPropertyAssignment(prop) && /^(?:name|title|label)$/.test(prop.name.getText(ast).replace(/['"]/g, '')) && ts.isStringLiteralLike(prop.initializer));
                if (label) name = label.initializer.text;
              }
              recordDiscovered(node.initializer.text, name, source);
            }
            ts.forEachChild(node, visit);
          }
          visit(ast);
        }
      }
    }
  }
  walk(path.join(root, 'src/app'));
  walk(path.join(root, 'public'));
  notes.push(['Source scan', `Scanned ${count} application and public HTML/TypeScript files for literal page links. Assets, APIs, download exports, tests and unresolved dynamic bindings are excluded.`]);
}
async function publishedInventory() {
  const paths = new Map(), visited = new Set();
  async function sitemap(url) {
    if (visited.has(url)) return;
    if (visited.size > 100) throw new Error('Sitemap index limit exceeded');
    visited.add(url);
    const response = await fetch(url, { signal: AbortSignal.timeout(18000) });
    if (!response.ok) throw new Error(`HTTP ${response.status} fetching sitemap`);
    const source = await response.text();
    if (!/<(?:urlset|sitemapindex)\b/.test(source)) throw new Error('Published sitemap is not XML');
    const urls = [...source.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/g)].map(match => match[1].trim().replace(/&amp;/g, '&'));
    if (/<sitemapindex\b/.test(source)) {
      for (const child of urls) if (new URL(child).origin === origin) await sitemap(child);
    } else for (const url of urls) {
      const dest = eligiblePage(url);
      if (dest) paths.set(dest.path, '');
    }
  }
  try { await sitemap(origin + '/sitemap.xml'); notes.push(['Published sitemap', `${paths.size} page URLs found across ${visited.size} sitemap files.`]); }
  catch (error) { notes.push(['Published sitemap', 'Fetch failed: ' + error.message]); }
  try {
    const response = await fetch(origin + '/sitemap-pages.json', { signal: AbortSignal.timeout(18000) });
    if (response.ok) {
      const titles = await response.json();
      for (const [url, name] of Object.entries(titles)) {
        const dest = eligiblePage(url);
        if (dest && typeof name === 'string') paths.set(dest.path, name);
      }
    }
  } catch (error) { notes.push(['Published page names', 'Fetch failed: ' + error.message]); }
  try {
    const response = await fetch(origin, { signal: AbortSignal.timeout(18000) });
    if (response.ok) scanMarkup(await response.text(), 'Published homepage navigation');
  } catch (error) { notes.push(['Published homepage links', 'Fetch failed: ' + error.message]); }
  return paths;
}
function addLink(name, url, category, subcategory, group, source, rank = 80) {
  const dest = destination(url);
  if (!dest) return;
  if (!dest.internal) { external.push({ name: clean(name), url: dest.url, category, subcategory, group, source }); return; }
  const item = addPage(dest.path, name, category, subcategory, group, source, rank);
  if (!item) return;
  const trail = [category, subcategory, group].filter(Boolean).join(' > ');
  item.placements.add(trail);
  placements.push({ category, subcategory, group, name: clean(name), linked: dest.path, target: item.path, source });
}
const cmsSnapshot = JSON.parse(fs.readFileSync(path.join(root, 'public/sitemap-cms-pages.json'), 'utf8'));
const storedTitles = JSON.parse(fs.readFileSync(path.join(root, 'public/sitemap-pages.json'), 'utf8'));
const allTitles = sitemapInMemory();
async function cmsCollection(collection) {
  const items = [], seen = new Set();
  for (let page = 1; page <= 200; page++) {
    const url = new URL(origin + '/api/cms.php');
    url.searchParams.set('collection', collection);
    url.searchParams.set('pagination[page]', String(page));
    const response = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(18000) });
    if (response.status === 404) return { collection, items: [], status: 'Collection unavailable (404)' };
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.data)) throw new Error('Invalid CMS collection response');
    const pagination = payload.meta?.pagination;
    if (pagination && pagination.page !== page) throw new Error('CMS did not advance pagination');
    for (let raw of payload.data) {
      const item = raw.attributes ? { ...raw.attributes, id: raw.id } : raw;
      const key = item.documentId || item.id || item.slug;
      if (!seen.has(key)) { seen.add(key); items.push(item); }
    }
    if (!pagination || page >= pagination.pageCount) {
      if (pagination && items.length !== pagination.total) throw new Error(`Expected ${pagination.total} entries, received ${items.length}`);
      return { collection, items, status: 'Fetched published CMS collection' };
    }
  }
  throw new Error('CMS pagination exceeded limit');
}
function fallbackCategory(key, title) {
  const tests = [
    ['Resources', 'Blogs', /^\/insights\//], ['Resources', 'Use Cases', /^\/use-cases\//],
    ['Resources', 'Case Studies', /^\/case-studies\//], ['Resources', 'Checklists', /^\/checklists\//],
    ['Resources', 'Data Sheets', /^\/datasheets\//], ['Resources', 'Product Comparisons', /^\/compare-products\//],
    ['Company', 'Vendor Partners', /^\/vendor-partners\//], ['Company', 'Company Pages', /^\/company\//],
    ['Account & Transactions', 'Account and checkout', /(?:^|\/)(?:login|signup|checkout|payments?|cart|sign-in|sign-up)(?:\/|$)|-(?:login|signup|checkout)(?:\/|$)/],
    ['Company', 'Legal & Support', /privacy|terms|refund|policy|support|sla|acceptable-use|grievance|abuse|status/],
    ['Resources', 'Resource Library', /insight|resource|glossary|guide|podcast|webinar|case-stud|knowledge|demo|faq|whats-new|calculator|sitemap|datasheet|checklist/],
    ['Company', 'About & Contact', /about|contact|career|leadership|testimonial|review|partner|association|award|certification/],
    ['Digital Trust', 'Other Digital Trust Pages', /ssl|certificate|pki|digital-sign|code-sign|signing|trust|digicert|sectigo|thawte|geotrust|vmc|encryption/],
    ['Data Protection', 'Other Data Protection Pages', /backup|disaster|recovery|acronis|veeam|archiv|data-protection/],
    ['Security', 'Other Security Pages', /security|cyber|firewall|sase|zero-trust|soc|siem|edr|xdr|mdr|ransom|threat|vapt|identity|access|phishing|forensic|dpdp|compliance|vulnerability/],
    ['AI', 'Other AI Pages', /(^|\/)ai-|artificial-intelligence|automation|agent|chatbot|copilot|genai|machine-learning|inference|n8n/],
    ['Productivity', 'Other Productivity Pages', /microsoft-365|m365|workspace|desktop|collaboration|teams|sharepoint|exchange|email|conferencing|contact-center|whatsapp/],
    ['Cloud', 'Other Cloud Pages', /cloud|server|vps|kubernetes|container|database|storage|compute|network|gpu|colocation|bare-metal|infrastructure|devops|dataops|openshift/],
    ['Web Presence', 'Other Web Presence Pages', /domain|hosting|wordpress|website|web-design|cpanel|plesk|seo/],
    ['Solutions', 'Other Solutions', /industry|industrial|manufacturing|government|healthcare|retail|bfsi|bank|logistics|hospitality|education|technology/],
  ];
  if (key === '/') return ['Website', 'Home'];
  return tests.find(([, , pattern]) => pattern.test(key + ' ' + title.toLowerCase()))?.slice(0, 2) || ['Other Website Pages', 'Review classification'];
}
async function build() {
  const refreshed = process.argv.includes('--refresh-cms');
  const results = refreshed ? await Promise.all(['blogs', 'use-cases', 'case-studies', 'checklists'].map(async collection => {
    try { return await cmsCollection(collection); } catch (error) { return { collection, items: [], status: `Fetch failed: ${error.message}` }; }
  })) : [];
  for (const result of results) notes.push([`CMS: ${result.collection}`, `${result.status}; ${result.items.length} entries`]);
  const freshPrefixes = new Set(results.filter(result => result.status === 'Fetched published CMS collection').map(result => ({ blogs: 'insights', 'use-cases': 'use-cases' })[result.collection]).filter(Boolean));
  for (const [key, name] of Object.entries(allTitles)) {
    if (freshPrefixes.has(key.split('/')[1]) && key.split('/').length > 2) continue;
    addPage(key, name, '', '', '', 'Current routes / generated sitemap');
  }
  for (const top of MEGA_MENU) for (const tab of top.tabs) {
    for (const group of tab.groups) for (const item of group.items) {
      addLink(item.title, menuItemLink(item.title, top.label, catalog, item.link), top.label, tab.label, group.heading || '', 'Mega menu', 100);
    }
    for (const card of tab.featureCards || []) if (card.link) addLink(card.title, card.link, top.label, tab.label, 'Featured', 'Menu featured card', 40);
  }
  for (const entry of DIRECTORY) addPage('/' + slugify(entry.name), entry.name, entry.cat, entry.group, '', 'Service directory', 70);
  for (const slug of catalog.slugs) {
    const entry = catalog.entryBySlug(slug);
    addPage('/' + slug, entry.name, entry.cat, entry.group, '', 'Service catalogue router', 60);
  }
  for (const category of TOOL_CATEGORIES) for (const tool of category.tools) addPage('/tools/' + tool.id, tool.name, 'Tools', category.name, tool.group, 'Tools catalogue', 110, 'Tool');
  for (const [slug, page] of Object.entries(COMPANY_PAGES)) addPage('/company/' + slug, page.title, 'Company', page.eyebrow || 'Company Pages', '', 'Company data', 65);
  const vendors = readConstant('src/app/pages/vendor-partner.page.ts', 'PARTNERS');
  for (const [slug, name] of Object.entries(vendors)) addPage('/vendor-partners/' + slug, name, 'Company', 'Vendor Partners', '', 'Vendor partner dictionary', 65);
  for (const category of DIRECTORY_CATEGORIES) addPage('/category/' + slugify(category.name), category.name, category.name, 'Category overview', '', 'Category router', 75, 'Category landing page');
  for (const menu of MEGA_MENU) {
    if (!['Company', 'Insights'].includes(menu.label)) addPage('/category/' + slugify(menu.label), menu.label, menu.label, 'Category overview', '', 'Category router', 75, 'Category landing page');
  }
  for (const study of CASE_STUDIES) addPage('/case-studies/' + study.id, study.headline || storedTitles['/case-studies/' + study.id] || study.summary, 'Resources', 'Case Studies', study.mainCategory + ' / ' + study.subCategory, 'Case study seed', 95, 'Case study');
  for (const item of CHECKLISTS) addPage('/checklists/' + item.slug, item.title, 'Resources', 'Checklists', item.topic, 'Checklist data', 95, 'Checklist');
  for (const item of PRODUCT_DATASHEETS) addPage('/datasheets/' + item.slug, item.productName + ' Datasheet', 'Resources', 'Data Sheets', '', 'Datasheet data', 95, 'Datasheet');
  for (const item of PRODUCT_COMPARISONS) addPage('/compare-products/' + (item.detailSlug || `${slugify(item.left)}-vs-${slugify(item.right)}`), item.title || `${item.leftLabel || item.left} vs ${item.rightLabel || item.right}`, 'Resources', 'Product Comparisons', item.category || '', 'Comparison data', 95, 'Product comparison');
  for (const [slug, page] of Object.entries(SIMPLE_PAGES)) {
    if (concrete.get('/' + slug)?.loadComponent?.toString().includes('simple.page')) addPage('/' + slug, page.t, '', '', '', 'Simple page data');
  }
  for (const result of results) for (const item of result.items) {
    const slug = clean(item.slug);
    if (!slug) continue;
    const name = clean(item.title || item.headline || item.summary);
    if (!name) continue;
    const format = ({ blogs: 'Blogs', 'use-cases': 'Use Cases', 'case-studies': 'Case Studies', checklists: 'Checklists' })[result.collection];
    const prefix = ({ blogs: 'insights', 'use-cases': 'use-cases', 'case-studies': 'case-studies', checklists: 'checklists' })[result.collection];
    addPage('/' + prefix + '/' + slug, name, 'Resources', format, clean([item.mainCategory, item.subCategory || item.category].filter(Boolean).join(' / ')), `Live CMS: ${result.collection}`, 120, format === 'Blogs' ? 'CMS article' : 'CMS resource page');
    if (result.collection === 'blogs' && /^checklists?$/i.test(clean(item.category))) addPage('/checklists/' + slug, name, 'Resources', 'Checklists', item.mainCategory || item.product || '', 'Live CMS: blogs (checklist)', 120, 'Checklist');
    if (result.collection === 'blogs' && /^case\s*-?\s*stud(?:y|ies)$/i.test(clean(item.category))) addPage('/case-studies/' + slug, name, 'Resources', 'Case Studies', item.mainCategory || '', 'Live CMS: blogs (case study)', 120, 'Case study');
    if (result.collection === 'blogs' && /^use\s*-?\s*cases?$/i.test(clean(item.category))) addPage('/use-cases/' + slug, name, 'Resources', 'Use Cases', item.mainCategory || '', 'Live CMS: blogs (use case)', 120, 'CMS resource page');
  }
  // Include literal links in the shared header, utility bar and footer. Angular bindings are resolved above.
  function textContent(node) { return node.nodeName === '#text' ? node.value : (node.childNodes || []).map(textContent).join(' '); }
  for (const [file, location] of [['header.component.html', 'Header'], ['utility-bar.component.html', 'Utility bar'], ['footer.component.html', 'Footer']]) {
    const template = parse5.parseFragment(fs.readFileSync(path.join(root, 'src/app/layout', file), 'utf8'));
    function walk(node) {
      if (node.tagName === 'a') {
        const attrs = Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]));
        const url = attrs.routerlink || attrs.href;
        const name = clean(attrs['aria-label'] || textContent(node));
        if (name && url && !url.includes('{{')) {
          const dest = destination(url);
          const existing = dest?.internal && pages.get(resolve(dest.path));
          addLink(name, url, existing?.category || 'Company', existing?.subcategory || 'Website links', location, location + ' template', 10);
        }
      }
      for (const child of node.childNodes || []) walk(child);
    }
    walk(template);
  }
  const redirects = [];
  for (const [key, route] of concrete) {
    if (route.redirectTo !== undefined) redirects.push({ path: key, target: resolve(key), name: storedTitles[key] || humanize(key.split('/').pop()), match: route.pathMatch || 'prefix' });
    else if (key !== '/404') addPage(key, route.data?.searchTitle || route.data?.pageTitle || route.data?.title || route.title || allTitles[key], '', '', '', 'Explicit route');
  }
  // Audit every discovery source into the same inventory, including URL aliases.
  for (const [url, name] of Object.entries(storedTitles)) recordDiscovered(url, name, 'Saved sitemap page names');
  for (const [url, name] of Object.entries(allTitles)) recordDiscovered(url, name, 'Current generated sitemap');
  for (const [url, meta] of Object.entries(PAGE_SEO)) recordDiscovered('/' + url, meta.title, 'Curated page SEO metadata');
  for (const [url, route] of concrete) recordDiscovered(url, route.data?.searchTitle || route.data?.pageTitle || route.data?.title || route.title || storedTitles[url] || humanize(url.split('/').pop()) || 'Home', 'Explicit application routes');
  scanSourceFiles();
  if (refreshed) {
    const published = await publishedInventory();
    for (const [url, name] of published) recordDiscovered(url, name || storedTitles[url] || allTitles[url], 'Published website sitemap');
  }
  const pageRows = [...pages.values()].map(item => {
    let classification = 'Navigation / structured content';
    if (item.path === '/') Object.assign(item, { category: 'Website', subcategory: 'Home', group: '' });
    if (!item.category) {
      [item.category, item.subcategory] = fallbackCategory(item.path, item.name);
      classification = 'Inferred from URL / title';
    }
    if (item.subcategory === 'Website links') classification = 'Website link';
    if (!item.subcategory) item.subcategory = 'General';
    const explicit = concrete.get(item.path);
    const known = explicit || allTitles[item.path] || catalog.slugs.includes(item.path.slice(1)) || item.sources.has('Company data') || item.sources.has('Vendor partner dictionary') || item.path.startsWith('/category/');
    const genericVendor = item.path.startsWith('/vendor-partners/') && item.sources.has('Vendor partner dictionary') && !explicit;
    if (genericVendor || item.path.startsWith('/under-construction/') || item.path.startsWith('/no-data')) item.type = 'Under construction';
    else if (!known && !item.type) item.type = 'Linked page (verify availability)';
    else if (!item.type) item.type = 'Website page';
    item.classification = classification;
    return item;
  }).sort((a, b) => sortText(a.category, b.category) || sortText(a.subcategory, b.subcategory) || sortText(a.group, b.group) || sortText(a.name, b.name));
  const grouped = new Map();
  for (const item of pageRows) {
    const key = JSON.stringify([item.category, item.subcategory]);
    if (!grouped.has(key)) grouped.set(key, { category: item.category, subcategory: item.subcategory, count: 0, inferred: 0, unfinished: 0 });
    const group = grouped.get(key); group.count++; group.inferred += item.classification.startsWith('Inferred'); group.unfinished += item.type === 'Under construction';
  }
  const ext = [...new Map(external.map(item => [JSON.stringify([item.category, item.subcategory, item.name, item.url]), item])).values()].sort((a, b) => sortText(a.category, b.category) || sortText(a.subcategory, b.subcategory) || sortText(a.name, b.name));
  const menu = [...new Map(placements.map(item => [JSON.stringify(item), item])).values()].sort((a, b) => sortText(a.category, b.category) || sortText(a.subcategory, b.subcategory) || sortText(a.name, b.name));
  const byPath = new Map(pageRows.map(item => [item.path, item]));
  const master = [...pageRows.map(item => ({ ...item, target: item.path }))];
  for (const item of redirects) {
    const target = byPath.get(item.target);
    const [category, subcategory] = target ? [target.category, target.subcategory] : fallbackCategory(item.path, item.name);
    master.push({ path: item.path, target: item.target, name: item.name, category, subcategory, type: 'Redirect', sources: new Set(['Explicit application routes']), names: new Set([item.name]), classification: target?.classification || 'Inferred from URL / title' });
  }
  master.sort((a, b) => sortText(a.category, b.category) || sortText(a.subcategory, b.subcategory) || sortText(a.name, b.name) || sortText(a.path, b.path));
  const masterByPath = new Map(master.map(item => [item.path, item]));
  const allNames = new Map();
  for (const item of master) for (const name of new Set([item.name, ...item.names])) {
    const key = JSON.stringify([name, item.path]);
    allNames.set(key, [name, origin + item.path, item.category, item.subcategory, item.type, item.target.startsWith('/') ? origin + item.target : item.target]);
  }
  for (const item of menu) {
    const page = masterByPath.get(item.linked) || masterByPath.get(item.target);
    const label = displayName(item.name, item.linked);
    if (page) allNames.set(JSON.stringify([label, item.linked]), [label, origin + item.linked, item.category, item.subcategory, page.type, origin + item.target]);
  }
  const nameRows = [...allNames.values()].sort((a, b) => sortText(a[2], b[2]) || sortText(a[3], b[3]) || sortText(a[0], b[0]));
  const coverage = [...coverageSources].map(([source, found]) => {
    const missing = [...found].filter(url => !masterByPath.has(url) && !masterByPath.has(resolve(url)));
    assert.deepEqual(missing, [], `Unlisted page URLs from ${source}`);
    return [source, found.size, found.size - missing.length, missing.length];
  }).sort((a, b) => sortText(a[0], b[0]));
  const generatedAt = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' }) + ' IST';
  const sheets = [
    { name: 'All Pages', headers: ['Page Name', 'Website URL', 'Category', 'Subcategory', 'Localhost URL', 'Page Type', 'Destination URL', 'Other Page Names', 'Sources'], widths: [58, 68, 23, 35, 68, 29, 68, 85, 85], rows: master.map(item => [item.name, origin + item.path, item.category, item.subcategory, localOrigin + item.path, item.type, item.target.startsWith('/') ? origin + item.target : item.target, [...item.names].filter(name => name !== item.name).join('; '), [...item.sources].join('; ')]) },
    { name: 'All Page Names', headers: ['Page Name', 'Website URL', 'Category', 'Subcategory', 'Page Type', 'Destination URL'], widths: [75, 75, 25, 35, 30, 75], rows: nameRows },
    { name: 'Canonical Pages', headers: ['No.', 'Category', 'Subcategory', 'Group / Topic', 'Page Name', 'Website URL', 'Localhost URL', 'Path', 'Page Type', 'Classification', 'Sources', 'Menu Placements'], widths: [7, 22, 32, 35, 58, 66, 66, 52, 28, 30, 48, 65], rows: pageRows.map((item, index) => [index + 1, item.category, item.subcategory, item.group, item.name, origin + item.path, localOrigin + item.path, item.path, item.type, item.classification, [...item.sources].join('; '), [...item.placements].join('; ')]) },
    { name: 'Category Summary', headers: ['Category', 'Subcategory', 'Unique Pages', 'Inferred Classification', 'Under Construction'], widths: [25, 42, 18, 25, 22], rows: [...grouped.values()].map(item => [item.category, item.subcategory, item.count, item.inferred, item.unfinished]) },
    { name: 'Menu Hierarchy', headers: ['Category', 'Subcategory', 'Group', 'Link Name', 'Linked URL', 'Destination URL', 'Source'], widths: [23, 32, 32, 52, 68, 68, 25], rows: menu.map(item => [item.category, item.subcategory, item.group, item.name, origin + item.linked, origin + item.target, item.source]) },
    { name: 'Redirects', headers: ['Former Page Name', 'Original URL', 'Redirect Destination', 'Path Match'], widths: [45, 72, 72, 20], rows: redirects.sort((a, b) => sortText(a.path, b.path)).map(item => [item.name, origin + item.path, item.target.startsWith('/') ? origin + item.target : item.target, item.match]) },
    { name: 'External Links', headers: ['Category', 'Subcategory', 'Group', 'Link Name', 'External URL', 'Source'], widths: [23, 32, 30, 55, 92, 28], rows: ext.map(item => [item.category, item.subcategory, item.group, item.name, item.url, item.source]) },
    { name: 'Coverage Audit', headers: ['Discovery Source', 'Unique URLs Found', 'Included URLs', 'Missing URLs'], widths: [110, 22, 22, 22], rows: coverage },
    { name: 'Read Me', headers: ['Field', 'Details'], widths: [34, 120], rows: [
      ['Website', origin], ['Generated at', generatedAt], ['All website URLs including aliases', master.length], ['Page-name / URL pairs', nameRows.length], ['Canonical page URLs', pageRows.length], ['Menu placements', menu.length], ['Redirect URLs', redirects.length], ['External link placements', ext.length],
      ['Google Sheets', 'Upload website-pages.xlsx to Google Drive, then open with Google Sheets. Or in Google Sheets use File > Import > Upload and select website-pages.csv. XLSX preserves all workbook tabs, styling, filters and clickable links.'],
      ['All Pages', 'One row per discovered website URL, including redirect aliases in the main list. Page Name and Website URL are the first two columns. Original aliases have their destinations shown beside them.'],
      ['All Page Names', 'Includes alternate page names, catalogue names, menu labels, SEO titles and source link labels with their URLs. A page can therefore appear under several names. Canonical Pages keeps one row per destination.'],
      ['Coverage Audit', 'Checks that every eligible literal page URL found in repository HTML/TypeScript, route data, saved/current sitemaps, curated metadata and the published sitemap is present. Unresolved dynamic bindings and assets are not invented as pages.'],
      ['Category assignment', 'Main-menu category > menu tab (subcategory) > item group is preferred. A page appearing in multiple menus has its first placement as the primary category; all placements are listed on Menu Hierarchy and in the Menu Placements column.'],
      ['Additional pages', 'Structured catalogue, company pages, tools, comparisons, checklists, datasheets, vendor dictionary and concrete routes supplement menu pages. Pages without structured taxonomy are explicitly marked as inferred.'],
      ['Scope', 'Inventory of the current local repository and published CMS records, not an HTTP availability audit or a guarantee that local changes have been deployed. Dynamic parameter templates, assets, APIs, 404 and wildcard paths are not listed as pages.'],
      ['Under construction', 'Existing menu destinations for unfinished pages remain in the list with the Page Type set to Under construction. Linked-only legacy pages are marked Verify availability.'],
      ['CMS snapshot fallback', `If a live collection fails, generated sitemap entries use the saved CMS snapshot from ${cmsSnapshot.generatedAt}; an unavailable live refresh is recorded below.`],
      ['Regenerate', 'Run node scripts/export-website-pages.cjs --refresh-cms from the repository root. The export reads sitemap generation in memory and does not overwrite website navigation, routes or the sitemap.'],
      ...notes,
    ] },
  ];
  assert.equal(new Set(pageRows.map(item => item.path)).size, pageRows.length);
  assert.equal([...grouped.values()].reduce((sum, item) => sum + item.count, 0), pageRows.length);
  assert.deepEqual(pageRows.filter(item => !item.name || !item.category || !item.subcategory || /[:*]/.test(item.path)).map(item => ({ path: item.path, name: item.name, category: item.category, subcategory: item.subcategory })), []);
  assert.ok(!pageRows.some(item => concrete.get(item.path)?.redirectTo !== undefined));
  fs.mkdirSync(out, { recursive: true });
  writeWorkbook(sheets, generatedAt);
  for (const sheet of sheets.filter(sheet => ['All Pages', 'All Page Names', 'Category Summary', 'Menu Hierarchy', 'Redirects', 'External Links'].includes(sheet.name))) {
    const name = sheet.name === 'All Pages' ? 'website-pages' : sheet.name.toLowerCase().replace(/ /g, '-');
    const csv = '\ufeff' + [sheet.headers, ...sheet.rows].map(row => row.map(value => {
      let text = String(value ?? '');
      if (/^\s*[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    }).join(',')).join('\r\n') + '\r\n';
    fs.writeFileSync(path.join(out, name + '.csv'), csv);
  }
  const stats = { generatedAt, totalUrls: master.length, pageNames: nameRows.length, uniquePages: pageRows.length, categories: new Set(pageRows.map(item => item.category)).size, subcategories: grouped.size, menuPlacements: menu.length, redirects: redirects.length, externalLinks: ext.length, auditedSources: coverage.length, missingDiscoveredUrls: 0, underConstruction: pageRows.filter(item => item.type === 'Under construction').length, inferred: pageRows.filter(item => item.classification.startsWith('Inferred')).length, cms: results.map(({ collection, items, status }) => ({ collection, count: items.length, status })) };
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(stats, null, 2) + '\n');
  fs.writeFileSync(path.join(out, 'index.html'), downloadPage(stats));
  console.log(JSON.stringify(stats, null, 2));
}
const xml = value => String(value ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
function columnName(index) { let name = ''; for (index++; index; index = Math.floor((index - 1) / 26)) name = String.fromCharCode(65 + (index - 1) % 26) + name; return name; }
function writeWorkbook(sheets, generatedAt) {
  const files = {};
  const put = (file, text) => { files[file] = strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + text); };
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relNs = 'http://schemas.openxmlformats.org/package/2006/relationships';
  put('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
  put('_rels/.rels', `<Relationships xmlns="${relNs}"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  put('xl/workbook.xml', `<workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheets.map((sheet, i) => `<sheet name="${xml(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  put('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${relNs}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  put('xl/styles.xml', `<styleSheet xmlns="${ns}"><fonts count="3"><font><sz val="11"/><color rgb="FF183153"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF1565D8"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B2447"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F6FD"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  sheets.forEach((sheet, index) => {
    const relations = [], hyperlinks = [];
    const rows = [sheet.headers, ...sheet.rows].map((row, rowIndex) => {
      const cells = row.map((value, colIndex) => {
        const reference = columnName(colIndex) + (rowIndex + 1);
        const isLink = rowIndex > 0 && /^https?:\/\//.test(String(value));
        const style = rowIndex === 0 ? 1 : isLink ? (rowIndex % 2 ? 3 : 4) : (rowIndex % 2 ? 0 : 2);
        if (isLink) {
          const id = 'rId' + (relations.length + 1);
          relations.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(value)}" TargetMode="External"/>`);
          hyperlinks.push(`<hyperlink ref="${reference}" r:id="${id}"/>`);
        }
        return typeof value === 'number' ? `<c r="${reference}" s="${style}"><v>${value}</v></c>` : `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
      }).join('');
      const maxLines = Math.max(...row.map((value, i) => Math.ceil(String(value ?? '').length / Math.max(10, sheet.widths[i] - 3))));
      return `<row r="${rowIndex + 1}" ht="${rowIndex ? Math.min(150, Math.max(32, maxLines * 15 + 8)) : 34}" customHeight="1">${cells}</row>`;
    }).join('');
    const range = `A1:${columnName(sheet.headers.length - 1)}${sheet.rows.length + 1}`;
    put(`xl/worksheets/sheet${index + 1}.xml`, `<worksheet xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="${range}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="32"/><cols>${sheet.widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData><autoFilter ref="${range}"/>${hyperlinks.length ? '<hyperlinks>' + hyperlinks.join('') + '</hyperlinks>' : ''}<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/><headerFooter><oddHeader>${xml('XcellHost | ' + sheet.name)}</oddHeader><oddFooter>${xml(generatedAt + ' | &P / &N')}</oddFooter></headerFooter></worksheet>`);
    if (relations.length) put(`xl/worksheets/_rels/sheet${index + 1}.xml.rels`, `<Relationships xmlns="${relNs}">${relations.join('')}</Relationships>`);
  });
  const archive = zipSync(files, { level: 6 });
  const unzipped = unzipSync(archive);
  assert.equal(Object.keys(unzipped).length, Object.keys(files).length);
  for (const [filename, value] of Object.entries(files)) assert.deepEqual(unzipped[filename], value);
  fs.writeFileSync(path.join(out, 'website-pages.xlsx'), archive);
}
function downloadPage(stats) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>XcellHost Website Pages — Download Spreadsheet</title><style>*{box-sizing:border-box}body{margin:0;background:#f3f7fd;color:#173153;font:16px/1.6 system-ui,sans-serif}main{max-width:960px;margin:60px auto;padding:32px}header{background:#0b2447;color:white;padding:34px;border-radius:20px}header p{color:#c7d6ed}h1{font-size:34px;line-height:1.2;margin:10px 0}small{color:#47617e}.kicker{letter-spacing:2px;font-size:12px;color:#8bbcff}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:22px 0}.stats div,section{padding:22px;background:white;border:1px solid #dbe5f3;border-radius:14px}.stats b{display:block;font-size:27px;color:#1565d8}.stats span{font-size:13px}.downloads{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0}a{color:#1565d8}a.button{display:inline-block;text-decoration:none;border:1px solid #b9cde9;border-radius:10px;background:white;color:#183153;font-weight:700;padding:13px 20px}a.primary{background:#1565d8;color:white;border-color:#1565d8}h2{font-size:21px;margin:0 0 10px}section+section{margin-top:16px}li{margin:5px 0}.note{font-size:14px;color:#50647f}a:focus-visible{outline:3px solid #ff9000;outline-offset:3px}@media(max-width:620px){main{margin:12px auto;padding:16px}header{padding:24px}h1{font-size:27px}.stats{grid-template-columns:repeat(2,1fr)}.downloads a{width:100%;text-align:center}}</style></head><body><main><header><div class="kicker">XCELLHOST · WEBSITE INVENTORY</div><h1>Every page, organised.</h1><p>Page names and URLs, grouped by category and subcategory.</p><p>${xml(stats.generatedAt)}</p></header><div class="stats"><div><b>${stats.totalUrls}</b><span>Website URLs including aliases</span></div><div><b>${stats.categories}</b><span>Categories</span></div><div><b>${stats.subcategories}</b><span>Category / subcategory groups</span></div><div><b>${stats.redirects}</b><span>Redirects included in main list</span></div></div><div class="downloads"><a class="button primary" href="website-pages.xlsx" download>Download Excel workbook (.xlsx)</a><a class="button" href="website-pages.csv" download>Download all page URLs (.csv)</a><a class="button" href="all-page-names.csv" download>Download all page names (.csv)</a></div><section><h2>Open in Google Sheets</h2><ol><li>Download the Excel workbook above.</li><li>Upload it to Google Drive, then choose <strong>Open with → Google Sheets</strong>.</li><li>Use the column filters to select a category or subcategory. The first row stays frozen while you scroll.</li></ol><p class="note">The workbook has nine tabs. Start with All Pages for every URL or All Page Names for alternate names and their URLs. Category Summary, Menu Hierarchy, Canonical Pages, Redirects, External Links, Coverage Audit and Read Me provide the details. Website and localhost URLs are clickable.</p></section><section><h2>More downloads</h2><p><a href="category-summary.csv" download>Category summary CSV</a> · <a href="menu-hierarchy.csv" download>Menu hierarchy CSV</a> · <a href="redirects.csv" download>Redirects CSV</a> · <a href="external-links.csv" download>External links CSV</a></p><p class="note">Generated from the current repository and its published CMS data. Inferred categories, unfinished pages and linked-only pages are labelled in the workbook. This is a page inventory; it does not confirm deployment or HTTP availability.</p></section></main></body></html>`;
}
build().catch(error => { console.error(error); process.exitCode = 1; });
