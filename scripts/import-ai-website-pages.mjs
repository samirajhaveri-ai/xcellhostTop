import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sourceDirectory = process.argv[2];
if (!sourceDirectory) throw new Error('Usage: node scripts/import-ai-website-pages.mjs <source-directory>');

const pages = [
  ['ai-sales-assistant', 'AI Sales Assistant'],
  ['ai-navigation', 'AI Navigation'],
];

for (const [slug, title] of pages) {
  const source = readFileSync(join(sourceDirectory, `${slug}.html`), 'utf8');
  const head = source.match(/<head>([\s\S]*?)<\/head>/i)?.[1];
  const symbols = source.match(/<body[^>]*>\s*(<svg\b[\s\S]*?<\/svg>)/i)?.[1];
  const content = source.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0];
  const demoSection = /<section\b[^>]*\bid="talk"[^>]*>[\s\S]*?<\/section>(?=\s*<\/main>)/i;
  const script = [...source.matchAll(/<script>([\s\S]*?)<\/script>/gi)].at(-1)?.[1];
  const shellScript = /\/\* theme \*\/[\s\S]*?(?=\/\* reveal \+ counters \+ faq \*\/)/;

  if (!head || !symbols || !content || !demoSection.test(content) || !script || !shellScript.test(script)) {
    throw new Error(`Unexpected document structure in ${slug}.html`);
  }

  // The Angular shell owns navigation, theme, and enquiry forms.
  const embeddedHead = head.replace(/<script>([\s\S]*?)<\/script>/gi, '');
  const embeddedContent = content
    .replace('<main>', '<main data-banner-actions="off">')
    .replace(demoSection, '')
    .replaceAll('href="#talk"', `href="/contact" target="_top" data-open="xhCallback" data-topic="${title} Demo"`)
    .replaceAll('href="https://xcellhost.cloud/ai"', 'href="/category/ai" target="_top"')
    .replace(/href="https:\/\/xcellhost\.cloud\/((?:ai-voice-bot|ai-sales-assistant|ai-navigation)?(?:#[^"]+)?)"/g, 'href="/$1" target="_top"')
    .replace(/href="(https:\/\/xcellhost\.cloud\/[^"]+)"/g, 'href="$1" target="_top"');
  const embeddedScript = script.replace(shellScript, '');

  const output = `<!doctype html>
<html lang="en-IN"><head>${embeddedHead}
</head><body>
${symbols}
${embeddedContent}
<div id="xhToast" role="status"></div>
<script>${embeddedScript}</script>
</body></html>
`;

  writeFileSync(new URL(`../public/imported-pages/${slug}.html`, import.meta.url), output);
}
