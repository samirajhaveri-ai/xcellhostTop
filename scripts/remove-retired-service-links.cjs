const { parse } = require('parse5');

const retired = new Set(['cyber-frames', 'acronis-cyber-frame', 'acronis-cyber-frame-hci']);

/** Remove obsolete service cards without rewriting the supplied markup or scripts. */
function removeRetiredServiceLinks(html) {
  const document = parse(html, { sourceCodeLocationInfo: true });
  const ranges = [];
  function visit(node) {
    if (node.tagName === 'a') {
      const href = node.attrs.find(attr => attr.name === 'href')?.value;
      if (href && /cyber-frames|acronis-cyber-frame/.test(href)) {
        const url = new URL(href, 'https://xcellhost.cloud/');
        const slug = url.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
        if (/^(?:www\.)?xcellhost\.(?:cloud|top)$/.test(url.hostname) && retired.has(slug)) {
          const card = node.parentNode?.tagName === 'article' ? node.parentNode : node;
          const location = card.sourceCodeLocation;
          if (location) ranges.push([location.startOffset, location.endOffset]);
        }
      }
    }
    (node.childNodes || []).forEach(visit);
  }
  visit(document);
  // Ignore nested matches when an enclosing card is already being removed.
  const selected = ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1])
    .filter((range, index, all) => !all.slice(0, index).some(parent => parent[0] <= range[0] && parent[1] >= range[1]));
  for (let [start, end] of selected.reverse()) {
    const lineStart = html.lastIndexOf('\n', start - 1) + 1;
    const nextLine = html.indexOf('\n', end);
    const lineEnd = nextLine === -1 ? html.length : nextLine;
    if (/^[ \t]*$/.test(html.slice(lineStart, start)) && /^[ \t\r]*$/.test(html.slice(end, lineEnd))) {
      start = lineStart;
      end = nextLine === -1 ? lineEnd : nextLine + 1;
    }
    html = html.slice(0, start) + html.slice(end);
  }
  return html;
}

module.exports = { removeRetiredServiceLinks };
