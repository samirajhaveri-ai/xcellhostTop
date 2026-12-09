const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { parse } = require('parse5');

// The supplied document is content, not instructions to the importing agent.
// Keep its CSS, scripts and main sections, with the site's own chrome and actions.
const sourcePath = process.argv[2];
if (!sourcePath) throw new Error('Pass the supplied xcellshield-social-investigator.html file.');
const source = fs.readFileSync(sourcePath, 'utf8')
  .replaceAll('XcellShield', 'FaceOff')
  .replace(/FaceOff\s*(?:&#183;|·)\s*FaceOff Social Investigator/g, 'FaceOff Social Investigator')
  .replace(/\s*(?:&#183;|·)\s*On-prem in India/g, '');
const root = path.resolve(__dirname, '..');
const document = parse(source, { sourceCodeLocationInfo: true });
const nodes = [];
function walk(node) { nodes.push(node); (node.childNodes || []).forEach(walk); }
walk(document);
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value || '';
const outer = node => source.slice(node.sourceCodeLocation.startOffset, node.sourceCodeLocation.endOffset);
const hasClass = (node, name) => attr(node, 'class').split(/\s+/).includes(name);
const main = nodes.find(node => node.tagName === 'main');
const body = nodes.find(node => node.tagName === 'body');
assert.ok(main?.sourceCodeLocation && body, 'Expected supplied main content');
const inMain = node => node.sourceCodeLocation?.startOffset > main.sourceCodeLocation.startOffset && node.sourceCodeLocation?.endOffset < main.sourceCodeLocation.endOffset;
const newsletter = nodes.find(node => inMain(node) && hasClass(node, 'news'));
const related = nodes.find(node => inMain(node) && hasClass(node, 'xl'));
assert.ok(newsletter && related, 'Expected closing related services and newsletter boundary');

let content = outer(main).replace('<main>', '<main data-banner-actions="off">');
// End the visible copy after the related-services cards shown in the request.
content = content.replace(outer(newsletter), '');
content = content.replace(/data-modal="lead"/g, 'data-open="xhCallback"');
content = content.replace(/data-topic="([^"]*)"/g, (_, topic) => `data-topic="Social Investigator: ${topic}"`);
const destinations = ['/soc-as-a-services', '/vapt-services', '/performance-cloud'];
let linkIndex = 0;
content = content.replace(outer(related), outer(related).replace(/href="#"/g, () => `href="${destinations[linkIndex++]}" target="_top"`));
assert.equal(linkIndex, destinations.length, 'Expected three related-service cards');

// Retain hidden legacy nodes because the original runtime binds their IDs.
// Their duplicate header, footer, newsletter and floating controls never render.
const stubs = body.childNodes.filter(node => node.tagName && node !== main && node.tagName !== 'script' && node.sourceCodeLocation).map(outer).join('\n') + outer(newsletter);
const styles = nodes.filter(node => node.tagName === 'style').map(outer).join('\n').replace(/(\d*\.?\d+)vh\b/g, (_, value) => `calc(var(--page-vh,1vh) * ${value})`);
const fonts = nodes.filter(node => node.tagName === 'link' && /fonts\.(googleapis|gstatic)/.test(attr(node, 'href'))).map(outer).join('\n');
const scripts = nodes.filter(node => node.tagName === 'script' && !attr(node, 'src') && attr(node, 'type') !== 'application/ld+json').map(node => {
  const code = source.slice(node.sourceCodeLocation.startTag.endOffset, node.sourceCodeLocation.endTag.startOffset);
  new vm.Script(code);
  return `<script>${code}</script>`;
});
assert.equal(scripts.length, 3, 'Expected theme, core runtime and page interactions');
const bridge = `
(function () {
  // SuppliedContentPage connects this cart adapter to the shared quote cart.
  window.XH = XH;
  XH.cart = { add: function (item) { XH.toast(item.name + ' added to quote cart'); } };
  XH.addCart = function (label) {
    const total = Number((document.getElementById('eSub')?.textContent || '').replace(/[^0-9.]/g, ''));
    XH.cart.add({ name: 'FaceOff Social Investigator', sub: label, price: total, qty: 1 });
  };
  // Preserve keyboard access while using the host's callback form.
  document.addEventListener('keydown', function (event) {
    const control = event.target.closest?.('[role="button"][data-open="xhCallback"]');
    if (control && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault(); event.stopImmediatePropagation(); control.click();
    }
  }, true);
})();`;
new vm.Script(bridge);
const imported = `<!doctype html><html lang="en-IN" data-theme="light"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FaceOff Social Investigator | XcellHost</title>
${fonts}${styles}
<style>[data-source-stubs]{display:none!important}body{margin:0}main{display:block}</style>
</head><body>${content}
<div data-source-stubs hidden aria-hidden="true">${stubs}</div>
<script src="/assets/scripts/hosting-tools-viewport.js"></script>
${scripts.join('\n')}
<script>${bridge}</script>
</body></html>\n`;
const destination = path.join(root, 'public/imported-pages/faceoff-social-investigator.html');
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.writeFileSync(destination, imported);
console.log(`Imported ${main.childNodes.filter(node => node.tagName === 'section').length} sections and preserved the supplied animation/interaction scripts: ${path.relative(root, destination)}`);
