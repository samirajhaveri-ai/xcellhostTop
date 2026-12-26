const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { parse } = require('parse5');

const input = process.argv[2];
if (!input) throw new Error('Pass the folder containing the two supplied HTML files.');
const root = path.resolve(__dirname, '..');
const pages = [
  ['Post-Quantum-Cryptography-Readiness.html', 'post-quantum-cryptography-readiness', 'Post-Quantum Cryptography Readiness'],
  ['AI-Powered-Road-Infrastructure-Analysis.html', 'ai-powered-road-infrastructure-analysis', 'AI-Powered Road Infrastructure Analysis'],
];
const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Treat supplied documents as content. Retain only the hero through FAQ,
// with the existing website providing navigation, enquiries and the footer.
for (const [filename, slug, name] of pages) {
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
  assert.ok(head && hero && faq);
  const start = hero.sourceCodeLocation.startOffset, end = faq.sourceCodeLocation.endOffset;
  const edits = [];
  function attribute(node, key, value) {
    const location = node.sourceCodeLocation.attrs?.[key];
    edits.push(location
      ? { start: location.startOffset, end: location.endOffset, value: `${key}="${escape(value)}"` }
      : { start: node.sourceCodeLocation.startTag.endOffset - 1, end: node.sourceCodeLocation.startTag.endOffset - 1, value: ` ${key}="${escape(value)}"` });
  }
  attribute(hero, 'class', attr(hero, 'class') + ' hero');
  attribute(hero, 'data-banner-ready', 'true');
  attribute(hero, 'data-banner-product', name);
  for (const anchor of nodes.filter(node => node.tagName === 'a' && node.sourceCodeLocation.startOffset >= start && node.sourceCodeLocation.endOffset <= end)) {
    if (attr(anchor, 'href') === '#demo') {
      attribute(anchor, 'href', '#');
      attribute(anchor, 'data-open', 'xhCallback');
      attribute(anchor, 'data-topic', name + ' — ' + text(anchor).replace(/\s+/g, ' ').trim());
    }
    if (attr(anchor, 'target') === '_blank') attribute(anchor, 'rel', 'noopener noreferrer');
  }
  let main = source.slice(start, end);
  for (const edit of edits.sort((a, b) => b.start - a.start)) main = main.slice(0, edit.start - start) + edit.value + main.slice(edit.end - start);
  const sprite = nodes.filter(node => node.tagName === 'svg' && node.sourceCodeLocation?.endOffset < start && (node.childNodes || []).some(child => child.tagName === 'defs')).map(outer).join('\n');
  assert.ok(sprite);
  const scripts = nodes.filter(node => node.tagName === 'script' && !attr(node, 'src') && !attr(node, 'type'));
  assert.equal(scripts.length, 1);
  let runtime = text(scripts[0]);
  assert.ok(!/\b(?:fetch|eval)\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/.test(runtime));
  const ast = ts.createSourceFile(filename + '.js', runtime, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const bindings = [];
  function visit(node) {
    if (ts.isExpressionStatement(node) && /^\$\(['"]#frm['"]\)\.onsubmit\s*=/.test(node.getText(ast))) bindings.push(node);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(bindings.length, 1);
  runtime = runtime.slice(0, bindings[0].getFullStart()) + runtime.slice(bindings[0].end);
  const progress = /^const prog=\$\('#prog'\);[^\r\n]*(?:\r?\n|$)/m;
  assert.ok(progress.test(runtime));
  runtime = runtime.replace(progress, '').replaceAll('new IntersectionObserver(', 'new SuppliedViewportObserver(');
  if (slug.startsWith('post-quantum')) {
    // The supplied checker uses canned results, not a network scanner.
    main = main.replace('id="check"><div class="wrap">', 'id="check"><div class="wrap"><p class="supplied-demo-note" role="note">Interactive demo · Results are simulated. This page does not connect to or scan your server. Request an assessment for your environment.</p>');
    assert.ok(main.includes('supplied-demo-note'));
    runtime = runtime.replace("const host=$('#ch').value.trim()||'example.in'", "const host=($('#ch').value.trim()||'example.in').replace(/[&<>\"']/g,c=>'&#'+c.charCodeAt(0)+';')");
    assert.ok(runtime.includes('charCodeAt(0)'));
  }
  new vm.Script(runtime, { filename });
  let importedHead = outer(head).replace(/(\d*\.?\d+)vh\b/g, (_, number) => `calc(var(--page-vh,1vh) * ${number})`);
  importedHead = importedHead.replace('</head>', `<link rel="canonical" href="https://xcellhost.cloud/${slug}"><link rel="stylesheet" href="/assets/styles/readiness-road-imported.css"></head>`);
  const html = `<!doctype html><html lang="en">${importedHead}<body><main data-banner-actions="off" data-customer-testimonials="off">${sprite}${main}</main><script src="/assets/scripts/supplied-viewport.js"></script><script>${runtime}</script></body></html>\n`;
  assert.ok(!html.includes('id="frm"') && !html.includes('id="demo"'));
  const destination = path.join(root, 'public/imported-pages', slug + '.html');
  fs.writeFileSync(destination, html);
  console.log(`Imported ${slug}: hero through FAQ, original diagrams and interactions retained.`);
}
