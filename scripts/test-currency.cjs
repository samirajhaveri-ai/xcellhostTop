const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '../src/app/core/currency-format.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const target = { exports: {} };new Function('module', 'exports', code)(target, target.exports);
const { convertMoney, formatMoney, formatMoneyText, singleMoneyPrice, moneyMatches } = target.exports;

test('INR and USD use the supplied 92.98 reference rate', () => {
  assert.equal(convertMoney(1, 'USD', 'INR'), 92.98);
  assert.equal(convertMoney(92.98, 'INR', 'USD'), 1);
  assert.equal(formatMoney(1776, 'INR', 'USD'), '$19.10');
  assert.equal(formatMoney(25, 'USD', 'INR'), '₹2,324.5');
  assert.ok(Math.abs(convertMoney(convertMoney(1776, 'INR', 'USD'), 'USD', 'INR') - 1776) < 1e-9);
});
test('repeated display changes retain the canonical quote', () => {
  const original = '₹1,776 / month + GST';
  for (let i = 0; i < 20; i++) {
    assert.equal(formatMoneyText(original, 'USD'), '$19.10 / month + GST');
    assert.equal(formatMoneyText(original, 'INR'), original);
  }
});
test('prices preserve punctuation, terms, and numeric plan specifications', () => {
  assert.equal(formatMoneyText('4 vCPU, 6 GB RAM. From ₹499, excluding GST.', 'USD'), '4 vCPU, 6 GB RAM. From $5.37, excluding GST.');
  assert.equal(formatMoneyText('₹1,000–₹2,000 / year', 'USD'), '$10.76–$21.51 / year');
  assert.equal(formatMoneyText('INR 2,399 + GST', 'USD'), '$25.80 + GST');
});
test('original dollar prices convert back to INR', () => {
  assert.equal(formatMoneyText('USD 12.50 / user', 'INR'), '₹1,162.25 / user');
  assert.equal(formatMoneyText('US$25 per month', 'INR'), '₹2,324.5 per month');
});
test('positive per-use prices do not round to free', () => {
  assert.equal(formatMoney(0.1, 'INR', 'USD'), '$0.00108');
  assert.notEqual(formatMoney(0.000001, 'USD', 'INR'), '₹0');
});
test('scaled amounts retain their value when converted', () => {
  assert.equal(formatMoneyText('₹1 lakh', 'USD'), '$1,075.50');
  assert.equal(formatMoneyText('₹0.5 crore', 'USD'), '$53,775.01');
  assert.equal(formatMoneyText('USD 1 million', 'INR'), '₹9,29,80,000');
  assert.equal(formatMoneyText('₹1 L', 'USD'), '$1,075.50');
  assert.equal(formatMoneyText('₹2 Cr', 'USD'), '$215,100.02');
});
test('currency buttons, technical specifications and other dollar currencies are unchanged', () => {
  for (const text of ['₹ INR', '$ USD', '99.95% SLA · 2 vCPU · 60 GB', 'AUD $25', 'SGD $99', 'CA$50']) {
    assert.equal(formatMoneyText(text, 'INR'), text);
  }
});
test('single quoted amounts support quantity totals; ranges and mixed fees stay descriptive', () => {
  assert.deepEqual(singleMoneyPrice('From ₹1,776/month + GST'), { unitAmount: 1776, currency: 'INR', locale: 'en-IN', prefix: 'From ', suffix: '/month + GST' });
  const price = singleMoneyPrice('₹1,776/month');
  assert.equal(formatMoney(price.unitAmount * 3, price.currency, 'USD'), '$57.30');
  for (const value of ['On quote', '₹1,000–2,000', '$10–$20', '₹1,000/month + ₹500 setup']) assert.equal(singleMoneyPrice(value), undefined);
});
test('split symbol/amount markup exposes precise token boundaries', () => {
  assert.deepEqual(moneyMatches('₹1,776/mo'), [{ start: 0, end: 6, numberStart: 1, amount: 1776, currency: 'INR' }]);
});
