const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const catalogFile = path.join(root, 'src/app/data/plantops-industries.data.ts');
const output = { exports: {} };
new Function('module', 'exports', ts.transpileModule(fs.readFileSync(catalogFile, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(output, output.exports);
const { PLANTOPS_INDUSTRIES: industries, PLANTOPS_INDUSTRY_GROUPS: groups, plantOpsIndustryPath: route } = output.exports;
assert.equal(industries.length, 20);
assert.equal(new Set(industries.map(industry => industry.slug)).size, industries.length);
const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const start = '<!-- plantops-industry-directory:start -->';
const end = '<!-- plantops-industry-directory:end -->';
const section = `${start}
<section class="sec po-industries" id="industries" aria-labelledby="po-industries-title"><div class="wrap">
<div class="po-industries-heading"><div><div class="ey">Industries we serve</div><h2 id="po-industries-title">Built for the way <span class="acc">your industry works.</span></h2><p class="lead">Explore PlantOps360 equipment workflows and maintenance priorities for your sector.</p></div><span class="po-industry-total"><b>${industries.length}</b>industries</span></div>
<div class="po-industry-groups">${groups.map(group => {
  const items = industries.filter(industry => industry.group === group.id);
  return `<article class="po-industry-group" data-industry-group="${group.id}"><div class="po-industry-group-heading"><span class="po-industry-group-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${escape(group.icon)}"/></svg></span><div><h3>${escape(group.name)}</h3><span>${items.length} industries</span></div></div><ul>${items.map(industry => `<li><a href="${route(industry.slug)}" target="_top"><span>${escape(industry.name)}</span><svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>`).join('')}</ul></article>`;
}).join('\n')}</div>
<div class="po-industry-footer"><p>Find the right workflow <strong>for your plant.</strong></p><a class="btn b" href="${route()}" target="_top">View all industries <svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg></a></div>
</div></section>
${end}`;
const runtime = `<script>
// Animate the directory against the outer viewport of the shared page shell.
(function(){
 const section=document.getElementById('industries');if(!section)return;
 const outer=window.frameElement?parent:window;let pending=0;
 function reveal(){pending=0;const offset=window.frameElement?window.frameElement.getBoundingClientRect().top:0;
  section.querySelectorAll('.po-industry-group:not(.po-industry-entered)').forEach((card,index)=>{const r=card.getBoundingClientRect();if(r.top+offset<outer.innerHeight&&r.bottom+offset>0){card.style.setProperty('--industry-delay',(index*75)+'ms');card.classList.add('po-industry-entered')}});
 }
 function schedule(){if(!pending)pending=outer.requestAnimationFrame(reveal)}
 outer.addEventListener('scroll',schedule,{passive:true});outer.addEventListener('resize',schedule,{passive:true});document.fonts.ready.then(schedule);schedule();
 window.addEventListener('pagehide',()=>{outer.removeEventListener('scroll',schedule);outer.removeEventListener('resize',schedule);if(pending)outer.cancelAnimationFrame(pending)},{once:true});
})();
</script>`;
const runtimeStart = '<!-- plantops-industry-animation:start -->';
const runtimeEnd = '<!-- plantops-industry-animation:end -->';
const file = path.join(root, 'public/imported-pages/plantops360.html');
let html = fs.readFileSync(file, 'utf8');
if (html.includes(start)) {
  html = html.slice(0, html.indexOf(start)) + section + html.slice(html.indexOf(end) + end.length);
} else {
  assert.ok(html.includes('<div class="inds rv" id="inds"></div>'));
  html = html.replace('<h3 class="rv" style="font-size:20px;margin-top:34px">Industries served</h3>', '')
    .replace('<div class="inds rv" id="inds"></div>', '')
    .replace(/^\$\('#inds'\)\.innerHTML=.*(?:\r?\n|$)/m, '')
    .replace(/^\.inds\{.*(?:\r?\n|$)/m, '');
  const nextSection = '<section class="sec soft" id="roi">';
  assert.ok(html.includes(nextSection));
  html = html.replace(nextSection, section + '\n\n' + nextSection);
}
if (!html.includes('/assets/styles/plantops360-industries.css')) {
  html = html.replace('</head>', '<link rel="stylesheet" href="/assets/styles/plantops360-industries.css">\n</head>');
}
const animation = runtimeStart + '\n' + runtime + '\n' + runtimeEnd;
if (html.includes(runtimeStart)) {
  html = html.slice(0, html.indexOf(runtimeStart)) + animation + html.slice(html.indexOf(runtimeEnd) + runtimeEnd.length);
} else {
  html = html.replace('</main>', '</main>\n' + animation);
}
fs.writeFileSync(file, html);
console.log(`Synced ${industries.length} local industry links, ${groups.length} groups and the all-industries directory.`);
