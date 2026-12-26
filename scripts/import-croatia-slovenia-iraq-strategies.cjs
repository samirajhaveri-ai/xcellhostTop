const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { parse } = require('parse5');

const input = process.argv[2];
if (!input) throw new Error('Pass the strategy HTML directory, optionally followed by country names.');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(input);

// The supplied documents provide content, styles and interactions. Their prose
// does not change the requested import boundary or the website's shared shell.
const countries = process.argv.length > 3 ? process.argv.slice(3) : ['Croatia', 'Slovenia', 'Iraq'];
for (const country of countries) {
  const slug = country.toLowerCase() + '-go-to-market-strategy';
  const filename = files.find(file => file.toLowerCase() === slug + '.html');
  assert.ok(filename, `Missing document for ${country}`);
  const source = fs.readFileSync(path.join(input, filename), 'utf8');
  const nodes = [];
  function walk(node) { nodes.push(node); (node.childNodes || []).forEach(walk); }
  walk(parse(source, { sourceCodeLocationInfo: true }));
  const attr = (node, key) => node.attrs?.find(item => item.name === key)?.value || '';
  const outer = node => source.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset);
  const body = nodes.find(node => node.tagName === 'body');
  const sections = body.childNodes.filter(node => node.tagName === 'section');
  const decisions = sections.find(node => attr(node, 'id') === 'decisions');
  const checklist = nodes.find(node => attr(node, 'id') === 'gdc');
  assert.equal(sections.length, 11, `${country}: expected hero and ten strategy sections`);
  assert.ok(attr(sections[0], 'class').split(/\s+/).includes('hero') && decisions === sections.at(-1));
  assert.ok(checklist?.sourceCodeLocation.startOffset > decisions.sourceCodeLocation.startOffset);

  // Finish immediately after the leadership checklist, before feedback,
  // sources and the standalone footer. Preserve the intermediate FAQ styles.
  let main = source.slice(sections[0].sourceCodeLocation.startOffset, checklist.sourceCodeLocation.endOffset) + '\n</div></section>';
  main = main.replace(/href="([^"/]+-go-to-market-strategy)\.html"/gi,
    (_, destination) => `href="/${destination.toLowerCase()}" target="_top"`);
  const sprite = body.childNodes.filter(node => node.tagName === 'svg').map(outer).join('\n');
  const fonts = nodes.filter(node => node.tagName === 'link' && /^https:\/\/fonts\./.test(attr(node, 'href'))).map(outer).join('\n');
  const styles = nodes.filter(node => node.tagName === 'style' && node.sourceCodeLocation.startOffset < sections[0].sourceCodeLocation.startOffset)
    .map(outer).join('\n').replace(/(\d*\.?\d+)vh\b/g, (_, number) => `calc(var(--page-vh,1vh) * ${number})`);
  const scripts = nodes.filter(node => node.tagName === 'script' && !attr(node, 'src') && !attr(node, 'type'));
  assert.equal(scripts.length, 1);
  let runtime = scripts[0].childNodes.map(node => node.value || '').join('');
  new vm.Script(runtime, { filename });
  assert.ok(!/\b(?:fetch|eval)\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/.test(runtime), `${country}: unexpected executable network code`);
  // These source map windows cover only the destination country. Include
  // Mumbai so the animated delivery route and both endpoint labels stay visible.
  const mapWindow = 'const W=D.win||[5,100,-40,50];';
  assert.ok(runtime.includes(mapWindow));
  runtime = runtime.replace(mapWindow, 'const bounds=D.win||[5,100,-40,50];const W=[Math.min(bounds[0],68.88),Math.max(bounds[1],76.88),Math.min(bounds[2],15.08),Math.max(bounds[3],23.08)];');
  const mapLabel = 'x="${x+(h[4]||8)}"';
  assert.ok(runtime.includes(mapLabel));
  runtime = runtime.replace(mapLabel, 'x="${x+(x>450?-8:(h[4]||8))}" text-anchor="${x>450?\'end\':\'start\'}"');
  for (const id of ['gmail', 'gsrc']) {
    const binding = new RegExp("^\\$\\('#" + id + "'\\)\\.(?:href|innerHTML)=.*(?:\\r?\\n|$)", 'm');
    assert.ok(binding.test(runtime), `${country}: missing ${id} binding`);
    runtime = runtime.replace(binding, '');
  }
  const navStart = runtime.indexOf("const nl=$$('#nav a')");
  const navEnd = runtime.indexOf('\n})();', navStart);
  assert.ok(navStart >= 0 && navEnd > navStart);
  runtime = runtime.slice(0, navStart) + "addEventListener('scroll',vis,{passive:true});" + runtime.slice(navEnd);

  // Full-height embeds must reveal against the outer viewport, rather than
  // treating every section as visible as soon as the iframe loads.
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
<title>${country} Go-to-Market Strategy | XcellHost (Internal)</title>
${fonts}${styles}<link rel="stylesheet" href="/assets/styles/country-strategy-briefing.css">
</head><body><main data-banner-actions="off" data-customer-testimonials="off">${sprite}${main}</main>
<script src="/assets/scripts/hosting-tools-viewport.js"></script><script>${runtime}</script></body></html>\n`;
  fs.writeFileSync(path.join(root, 'public/imported-pages', slug + '.html'), html.replace(/[ \t]+$/gm, ''));
  console.log(`Imported ${country}: 11 sections, ending at leadership approvals.`);
}
