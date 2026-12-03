import fs from 'node:fs';
import path from 'node:path';
import { applyCountryTrustStrip } from './country-strategy-trust.mjs';

const countries = [
  ['ireland-go-to-market-strategy.html', 'Ireland'],
  ['oman-go-to-market-strategy.html', 'Oman'],
  ['argentina-go-to-market-strategy.html', 'Argentina'],
  ['thailand-go-to-market-strategy.html', 'Thailand'],
  ['uganda-go-to-market-strategy.html', 'Uganda'],
  ['egypt-go-to-market-strategy.html', 'Egypt'],
  ['brazil-go-to-market-strategy.html', 'Brazil'],
  ['ivory-coast-go-to-market-strategy.html', 'Ivory Coast'],
  ['portugal-go-to-market-strategy.html', 'Portugal'],
  ['morocco-go-to-market-strategy.html', 'Morocco'],
  ['armenia-go-to-market-strategy.html', 'Armenia'],
  ['azerbaijan-go-to-market-strategy.html', 'Azerbaijan'],
  ['bahrain-go-to-market-strategy.html', 'Bahrain'],
  ['denmark-go-to-market-strategy.html', 'Denmark'],
  ['israel-go-to-market-strategy.html', 'Israel'],
  ['italy-go-to-market-strategy.html', 'Italy'],
  ['kazakhstan-go-to-market-strategy.html', 'Kazakhstan'],
  ['kuwait-go-to-market-strategy.html', 'Kuwait'],
  ['malawi-go-to-market-strategy.html', 'Malawi'],
  ['mongolia-go-to-market-strategy.html', 'Mongolia'],
  ['netherlands-go-to-market-strategy.html', 'Netherlands'],
  ['norway-go-to-market-strategy.html', 'Norway'],
  ['turkey-go-to-market-strategy.html', 'Turkey'],
  ['uzbekistan-go-to-market-strategy.html', 'Uzbekistan'],
];

const sourceDirectory = process.argv[2];
if (!sourceDirectory) {
  throw new Error('Pass the directory containing the supplied country strategy HTML files.');
}

const destinationDirectory = path.resolve('public/imported-pages');
fs.mkdirSync(destinationDirectory, { recursive: true });

function faqEnd(mainBody, sourcePath) {
  const faq = /<section\b[^>]*\bid=["']faq["'][^>]*>/i.exec(mainBody);
  if (!faq) throw new Error(`Could not find the FAQ section in ${sourcePath}.`);

  const tags = /<\/?section\b[^>]*>/gi;
  tags.lastIndex = faq.index;
  let depth = 0;
  for (let tag = tags.exec(mainBody); tag; tag = tags.exec(mainBody)) {
    depth += /^<section\b/i.test(tag[0]) ? 1 : -1;
    if (depth === 0) return tags.lastIndex;
  }
  throw new Error(`Could not find the end of the FAQ section in ${sourcePath}.`);
}

const selectedCountries = new Set(process.argv.slice(3));
for (const [fileName, country] of countries) {
  if (selectedCountries.size && !selectedCountries.has(fileName.replace('-go-to-market-strategy.html', ''))) continue;
  const sourcePath = path.resolve(sourceDirectory, fileName);
  const source = fs.readFileSync(sourcePath, 'utf8');
  const documentOpen = source.match(/<!doctype[^>]*>\s*<html[^>]*>/i)?.[0];
  let head = source.match(/<head\b[\s\S]*?<\/head>/i)?.[0];
  const mainMatch = source.match(/<main\b([^>]*)>([\s\S]*?)<\/main>/i);

  if (!documentOpen || !head || !mainMatch) {
    throw new Error(`Could not find the document shell and main content in ${sourcePath}.`);
  }

  if (country === 'Egypt' || country === 'Ireland') {
    head = head.replace('</head>', '<link rel="stylesheet" href="/assets/styles/egypt-ireland-hero.css">\n</head>');
  } else {
    head = head.replace('</head>', '<link rel="stylesheet" href="/assets/styles/country-strategy-single-line-hero.css">\n</head>');
  }

  // New strategy documents link to their sources throughout the content.
  // Keep those references; retain the existing import boundary for older templates.
  const isCountryDocument = /id=["']ctHero["']/.test(mainMatch[2]);
  const mainBody = (isCountryDocument ? mainMatch[2] : mainMatch[2].slice(0, faqEnd(mainMatch[2], sourcePath))).trimEnd();
  const beforeMain = source.slice(source.indexOf('<body'), mainMatch.index);
  const sprite = [...beforeMain.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi)]
    .filter(match => /<symbol\b/i.test(match[0]))
    .map(match => match[0]).join('\n');
  const afterMain = source.slice(source.indexOf('</main>', mainMatch.index) + '</main>'.length);
  const scripts = [...afterMain.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)]
    .map(match => match[0])
    .join('\n');

  const imported = `${documentOpen}${head}<body>${sprite}<main${mainMatch[1]}>${mainBody}\n</main>${scripts}</body></html>\n`;
  const destinationPath = path.join(destinationDirectory, fileName);
  fs.writeFileSync(destinationPath, applyCountryTrustStrip(imported), 'utf8');
  console.log(`Imported ${country} strategy -> ${path.relative(process.cwd(), destinationPath)}`);
}
