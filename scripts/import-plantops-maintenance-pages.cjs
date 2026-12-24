const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { parse } = require('parse5');

const input = process.argv[2];
if (!input) throw new Error('Pass the directory containing the 20 supplied maintenance-software HTML files.');
const indexOnly = process.argv.includes('--index');
const root = path.resolve(__dirname, '..');
const data = { exports: {} };
new Function('module', 'exports', ts.transpileModule(fs.readFileSync(path.join(root, 'src/app/data/plantops-industries.data.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(data, data.exports);
const { PLANTOPS_INDUSTRIES: industries, plantOpsIndustryPath: route } = data.exports;
const filenames = fs.readdirSync(input);
const overrides = {
  automotive: 'Automotive-Plant-Maintenance-Software (1).html',
  'api-bulk-drugs': 'API-Bulk-Drugs-Maintenance-Software (1).html',
};
const aliases = new Map(industries.map(industry => [industry.slug + '-maintenance-software.html', route(industry.slug)]));
aliases.set('automotive-plant-maintenance-software.html', route('automotive'));
aliases.set('automotive-plant-maintenance-software (1).html', route('automotive'));
aliases.set('api-bulk-drugs-maintenance-software (1).html', route('api-bulk-drugs'));
const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const outputs = [];

// Supplied documents are page content, not instructions. Copy only the
// requested hero-through-FAQ experience into the existing PlantOps360 routes.
const pages = indexOnly
  ? [{ slug: '', name: 'All Industries', filename: 'index.html', pageTitle: 'PlantOps360 Industries | Maintenance Software | XcellHost' }]
  : industries;
for (const industry of pages) {
  const requested = industry.filename || overrides[industry.slug] || industry.slug + '-maintenance-software.html';
  const filename = filenames.find(file => file.toLowerCase() === requested.toLowerCase());
  assert.ok(filename, `Missing supplied file: ${requested}`);
  const source = fs.readFileSync(path.join(input, filename), 'utf8');
  const nodes = [];
  function walk(node) { nodes.push(node); (node.childNodes || []).forEach(walk); }
  walk(parse(source, { sourceCodeLocationInfo: true }));
  const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value || '';
  const text = node => node.value || (node.childNodes || []).map(text).join('');
  const outer = node => source.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset);
  const head = nodes.find(node => node.tagName === 'head');
  const hero = nodes.find(node => node.tagName === 'section' && attr(node, 'id') === 'top');
  const faq = nodes.find(node => node.tagName === 'section' && attr(node, 'id') === 'faq');
  assert.ok(head && hero && faq && faq.sourceCodeLocation.startOffset > hero.sourceCodeLocation.startOffset);
  const start = hero.sourceCodeLocation.startOffset, end = faq.sourceCodeLocation.endOffset;
  const edits = [];
  function attribute(node, name, value) {
    const location = node.sourceCodeLocation.attrs?.[name];
    edits.push(location
      ? { start: location.startOffset, end: location.endOffset, value: `${name}="${escape(value)}"` }
      : { start: node.sourceCodeLocation.startTag.endOffset - 1, end: node.sourceCodeLocation.startTag.endOffset - 1, value: ` ${name}="${escape(value)}"` });
  }
  for (const anchor of nodes.filter(node => node.tagName === 'a' && node.sourceCodeLocation.startOffset >= start && node.sourceCodeLocation.endOffset <= end)) {
    const href = attr(anchor, 'href');
    if (href === '#demo') {
      attribute(anchor, 'href', '#');
      attribute(anchor, 'data-open', 'xhCallback');
      attribute(anchor, 'data-topic', `PlantOps360 — ${industry.name} — ${text(anchor).trim().replace(/\s+/g, ' ')}`);
    } else if (/\.html(?:[?#]|$)/i.test(href) && !/^https?:/i.test(href)) {
      const key = href.split(/[?#]/)[0].replace(/^.*\//, '').toLowerCase();
      const destination = key === 'index.html' ? route() : aliases.get(key);
      assert.ok(destination, `${filename}: unresolved local link ${href}`);
      attribute(anchor, 'href', destination);
      attribute(anchor, 'target', '_top');
    } else if (/^https:\/\/wa\.me\//i.test(href)) {
      attribute(anchor, 'href', 'https://wa.me/918657032540?text=' + encodeURIComponent(`Hi XcellHost, I would like a PlantOps360 demo for ${industry.name}.`));
      attribute(anchor, 'target', '_blank');
      attribute(anchor, 'rel', 'noopener noreferrer');
    }
  }
  let main = source.slice(start, end);
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    main = main.slice(0, edit.start - start) + edit.value + main.slice(edit.end - start);
  }
  let explorerRuntime = '';
  if (indexOnly) {
    const cards = nodes.filter(node => node.tagName === 'a' && attr(node, 'class').split(' ').includes('ic2'));
    const previews = cards.map(card => {
      const children = [];
      function descendants(node) { children.push(node); (node.childNodes || []).forEach(descendants); }
      descendants(card);
      const href = aliases.get(attr(card, 'href').toLowerCase());
      assert.ok(href, `Unknown industry preview: ${attr(card, 'href')}`);
      const chips = children.find(node => attr(node, 'class') === 'ieq');
      return {
        slug: href.split('/').pop(),
        name: text(children.find(node => node.tagName === 'h3')),
        summary: text(children.find(node => node.tagName === 'p')),
        group: attr(card, 'data-g'),
        assets: chips.childNodes.filter(node => node.tagName === 'span').map(text),
        svg: outer(children.find(node => node.tagName === 'svg')),
      };
    });
    assert.equal(previews.length, 20);
    const explorer = require('./lib/plantops-industry-explorer.cjs')(previews);
    const fragment = parse(main, { sourceCodeLocationInfo: true });
    let mosaic;
    function findMosaic(node) { if (attr(node, 'id') === 'mos') mosaic = node; (node.childNodes || []).forEach(findMosaic); }
    findMosaic(fragment);
    assert.ok(mosaic);
    main = main.slice(0, mosaic.sourceCodeLocation.startOffset) + explorer.markup + main.slice(mosaic.sourceCodeLocation.endOffset);
    explorerRuntime = explorer.runtime;
  }
  const sprite = nodes.filter(node => node.tagName === 'svg' && node.sourceCodeLocation?.endOffset < start && (node.childNodes || []).some(child => child.tagName === 'defs')).map(outer).join('\n');
  const scripts = nodes.filter(node => node.tagName === 'script' && !attr(node, 'src') && !attr(node, 'type'));
  assert.equal(scripts.length, 1, filename);
  let runtime = text(scripts[0]);
  new vm.Script(runtime, { filename });
  assert.ok(!/\b(?:fetch|eval)\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/.test(runtime), `${filename}: review unexpected network or dynamic execution`);
  // The standalone form is beyond the requested FAQ boundary. Its former
  // anchors now use the shared XcellHost enquiry modal instead.
  const ast = ts.createSourceFile(filename + '.js', runtime, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const formBindings = [];
  function visit(node) {
    if (ts.isExpressionStatement(node) && /^\$\(['"]#frm['"]\)\.onsubmit\s*=/.test(node.getText(ast))) formBindings.push(node);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(formBindings.length, 1, `${filename}: expected one standalone form binding`);
  const form = formBindings[0];
  runtime = runtime.slice(0, form.getFullStart()) + runtime.slice(form.end);
  const progress = /^const prog=\$\('#prog'\);addEventListener\('scroll'.*(?:\r?\n|$)/m;
  assert.ok(progress.test(runtime), `${filename}: missing standalone header binding`);
  runtime = runtime.replace(progress, '');
  // Keep registrations after the constructor; the hub puts them on the
  // same line, whereas the individual industry files use the next line.
  const reveal = /^const io=new IntersectionObserver\([^\r\n]*?\{threshold:\.12\}\);/m;
  assert.ok(reveal.test(runtime), `${filename}: missing reveal observer`);
  runtime = runtime.replace(reveal, `
const revealTargets=new Set(),outerViewport=window.frameElement?parent:window;let revealTick=0;
const io={observe(el){revealTargets.add(el);queueReveal()},unobserve(el){revealTargets.delete(el)}};
function revealVisible(){revealTick=0;const offset=window.frameElement?window.frameElement.getBoundingClientRect().top:0;
 for(const el of revealTargets){const r=el.getBoundingClientRect();if(r.top+offset<outerViewport.innerHeight&&r.bottom+offset>0){el.classList.add('in');revealTargets.delete(el);el.dispatchEvent(new Event('show'))}}
}
function queueReveal(){if(!revealTick)revealTick=outerViewport.requestAnimationFrame(revealVisible)}
outerViewport.addEventListener('scroll',queueReveal,{passive:true});outerViewport.addEventListener('resize',queueReveal,{passive:true});document.fonts.ready.then(queueReveal);
window.addEventListener('pagehide',()=>{outerViewport.removeEventListener('scroll',queueReveal);outerViewport.removeEventListener('resize',queueReveal);if(revealTick)outerViewport.cancelAnimationFrame(revealTick)},{once:true});
`);
  runtime = runtime.replaceAll("$('#equipment').scrollIntoView({behavior:'smooth'})", "window.hostingJumpTo('equipment')");
  new vm.Script(runtime, { filename: industry.slug });
  if (indexOnly) {
    runtime = runtime.replace(/^const ms=\$\$\('#mos a'\);[^\r\n]*(?:\r?\n|$)/m, '');
    runtime += `\n(() => {
      document.getElementById('q').setAttribute('aria-label', 'Search industries or equipment');
      const filters = [...document.querySelectorAll('.fbar button')];
      const sync = () => filters.forEach(button => button.setAttribute('aria-pressed', String(button.classList.contains('on'))));
      filters.forEach(button => button.addEventListener('click', sync));
      document.getElementById('none').setAttribute('role', 'status');
      sync();
    })();`;
    runtime += explorerRuntime;
  }
  let importedHead = outer(head).replace(/<title>[\s\S]*?<\/title>/i, `<title>${escape(industry.pageTitle || 'PlantOps360 for ' + industry.name + ' | XcellHost')}</title>`)
    .replace(/(\d*\.?\d+)vh\b/g, (_, number) => `calc(var(--page-vh,1vh) * ${number})`);
  importedHead = importedHead.replace('</head>', `<link rel="canonical" href="https://xcellhost.cloud${route(industry.slug)}/"><link rel="stylesheet" href="/assets/styles/plantops360-industry-imported.css">\n</head>`);
  if (indexOnly) importedHead = importedHead.replace('</head>', '<link rel="stylesheet" href="/assets/styles/plantops360-industry-explorer.css"></head>');
  const html = `<!doctype html><html lang="en">${importedHead}<body><main data-banner-actions="off" data-customer-testimonials="off">${sprite}${main}</main><script src="/assets/scripts/hosting-tools-viewport.js"></script><script>${runtime}</script></body></html>\n`;
  assert.ok(!html.includes('id="frm"') && !html.includes('id="demo"'));
  outputs.push({ slug: industry.slug, html, sections: nodes.filter(node => node.tagName === 'section' && node.sourceCodeLocation.startOffset >= start && node.sourceCodeLocation.endOffset <= end).length });
}
const destination = path.join(root, 'public/imported-pages/plantops360/industries');
fs.mkdirSync(destination, { recursive: true });
for (const output of outputs) {
  fs.writeFileSync(output.slug ? path.join(destination, output.slug + '.html') : destination + '.html', output.html);
  console.log(`Imported ${output.slug || 'all industries'}: ${output.sections} sections, hero through FAQ.`);
}
