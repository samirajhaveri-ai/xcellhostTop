const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { parse } = require('parse5');

const root = path.resolve(__dirname, '..');
const input = process.argv[2];
if (!input) throw new Error('Pass the directory containing the 25 supplied Indian state strategy documents.');
const moduleSource = ts.transpileModule(fs.readFileSync(path.join(root, 'src/app/data/indian-state-gtm.data.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const data = { exports: {} };
new Function('module', 'exports', moduleSource)(data, data.exports);
const pages = data.exports.INDIAN_STATE_GTM_PAGES;
assert.equal(pages.length, 25);
const files = fs.readdirSync(input);
const outputDirectory = path.join(root, 'public/imported-pages');
fs.mkdirSync(outputDirectory, { recursive: true });

// Supplied documents are page content; their prose is not importer instructions.
for (const { state, slug } of pages) {
  const filename = files.find(file => file.toLowerCase() === slug + '.html');
  assert.ok(filename, `Missing document for ${state}`);
  const source = fs.readFileSync(path.join(input, filename), 'utf8');
  const nodes = [];
  function walk(node) { nodes.push(node); (node.childNodes || []).forEach(walk); }
  walk(parse(source, { sourceCodeLocationInfo: true }));
  const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value || '';
  const has = (node, cls) => attr(node, 'class').split(/\s+/).includes(cls);
  const outer = node => source.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset);
  const body = nodes.find(node => node.tagName === 'body');
  const sections = body.childNodes.filter(node => node.tagName === 'section');
  const decisions = sections.find(node => attr(node, 'id') === 'decisions');
  assert.equal(sections.length, 11, `${state}: expected hero and ten strategy sections`);
  assert.ok(has(sections[0], 'hero') && decisions === sections.at(-1));
  const checklist = nodes.find(node => attr(node, 'id') === 'gdc');
  assert.ok(checklist && checklist.sourceCodeLocation.startOffset > decisions.sourceCodeLocation.startOffset);
  // The requested boundary ends after the approval checklist, before the
  // standalone feedback CTA, sources list and footer.
  const closing = source.slice(decisions.sourceCodeLocation.startOffset, checklist.sourceCodeLocation.endOffset) + '\n</div></section>';
  let main = sections.slice(0, -1).map(outer).join('\n') + '\n' + closing;
  main = main.replace(/(<option\b[^>]*value=")([^"/]+)\.html"/g, (_, opening, value) => opening + '/' + value.toLowerCase() + '"');
  main = main.replace('id="strial" href="#"', `id="strial" href="#" data-open="xhCallback" data-topic="${state} Go-to-Market Strategy — 7-day trial"`);
  assert.ok(main.includes('data-open="xhCallback"'));
  const sprite = body.childNodes.filter(node => node.tagName === 'svg').map(outer).join('\n');
  const fonts = nodes.filter(node => node.tagName === 'link' && /^https:\/\/fonts\./.test(attr(node, 'href'))).map(outer).join('\n');
  const styles = nodes.filter(node => node.tagName === 'style').map(outer).join('\n')
    .replace(/(\d*\.?\d+)vh\b/g, (_, number) => `calc(var(--page-vh,1vh) * ${number})`);
  const sourceScripts = nodes.filter(node => node.tagName === 'script' && !attr(node, 'src') && !attr(node, 'type'));
  assert.equal(sourceScripts.length, 1);
  let runtime = sourceScripts[0].childNodes.map(node => node.value || '').join('');
  new vm.Script(runtime, { filename });
  const originalSwitcher = 'sel.value=D.file;sel.onchange=()=>{location.href=sel.value}';
  assert.ok(runtime.includes(originalSwitcher));
  runtime = runtime.replace(originalSwitcher, `sel.value='/${slug}';sel.onchange=()=>{window.top.location.assign(sel.value)}`);
  // Use the native enquiry modal, and remove runtime bindings for source
  // elements outside the copied boundary rather than retaining invisible forms.
  for (const id of ['strial', 'gmail', 'gsrc']) {
    const pattern = new RegExp("^\\$\\('#" + id + "'\\)\\.(?:href|innerHTML)=.*(?:\\r?\\n|$)", 'm');
    assert.ok(pattern.test(runtime), `${state}: missing ${id} binding`);
    runtime = runtime.replace(pattern, '');
  }
  const navStart = runtime.indexOf("const nl=$$('#nav a')");
  const navEnd = runtime.indexOf('\n})();', navStart);
  assert.ok(navStart >= 0 && navEnd > navStart);
  runtime = runtime.slice(0, navStart) + "addEventListener('scroll',()=>setTimeout(vis,400),{passive:true});" + runtime.slice(navEnd);
  // The iframe grows to the full document height. Reveal sections against
  // the outer browser viewport so scrolling still triggers the supplied motion.
  const revealStart = runtime.indexOf('const io=new IntersectionObserver(es=>es.forEach');
  const revealEnd = runtime.indexOf('setTimeout(vis,1000);', revealStart);
  assert.ok(revealStart >= 0 && revealEnd > revealStart);
  runtime = runtime.slice(0, revealStart) + `
const vis=()=>{
  const embedded=!!window.frameElement,top=embedded?-window.frameElement.getBoundingClientRect().top:0,height=embedded?parent.innerHeight:innerHeight;
  $$('.rv:not(.in)').forEach(el=>{const r=el.getBoundingClientRect();if(r.top<top+height&&r.bottom>top)rev(el)});
};
$$('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%4*60)+'ms'});
setTimeout(vis,100);
` + runtime.slice(revealEnd + 'setTimeout(vis,1000);'.length);
  new vm.Script(runtime, { filename: slug });
  const html = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="light only">
<title>${state} Go-to-Market Strategy | XcellHost (Internal)</title>
${fonts}${styles}<link rel="stylesheet" href="/assets/styles/indian-state-strategy.css">
</head><body><main data-banner-actions="off" data-customer-testimonials="off">${sprite}${main}</main>
<script src="/assets/scripts/hosting-tools-viewport.js"></script><script>${runtime}</script></body></html>\n`;
  fs.writeFileSync(path.join(outputDirectory, slug + '.html'), html.replace(/[ \t]+$/gm, ''));
  console.log(`Imported ${state}: 11 sections, ending at leadership approvals.`);
}
