import { DOCUMENT } from '@angular/common';
import { afterNextRender, ApplicationRef, DestroyRef, effect, Injectable, inject } from '@angular/core';
import { CurrencyService } from './currency.service';
import { convertMoney, currencyNumber, moneyMatches } from './currency-format';

const PRESERVE = 'script,style,noscript,template,code,pre,textarea,input,select,[contenteditable]:not([contenteditable="false"]),[data-currency-native],[data-preserve-currency],svg';
const STYLE = `
.xh-money{display:inline!important;font-size:0!important;line-height:0!important;font-family:inherit!important;font-weight:inherit!important;font-style:inherit!important;color:inherit!important;padding:0!important;margin:0!important;border:0!important;background:none!important;box-shadow:none!important;position:static!important;letter-spacing:inherit!important;text-transform:inherit!important}
.xh-money::after{content:attr(data-xh-money-display)!important;display:inline!important;position:static!important;font-family:inherit!important;font-weight:inherit!important;font-style:inherit!important;font-size:var(--xh-money-size)!important;line-height:var(--xh-money-line-height,normal)!important;color:inherit!important;background:none!important;text-transform:inherit!important;letter-spacing:inherit!important}
`;

/**
 * Convert the presentation of native and same-origin imported prices.
 * Canonical text nodes are retained: legacy calculators and cart handlers
 * continue reading their original amounts, including delayed callbacks.
 */
@Injectable({ providedIn: 'root' })
export class CurrencyDisplayService {
  private readonly document = inject(DOCUMENT);
  private readonly application = inject(ApplicationRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly currency = inject(CurrencyService);
  private readonly documents = new Map<Document, { observer: MutationObserver; load: EventListener; copy: EventListener }>();
  private readonly frames = new Map<HTMLIFrameElement, Document>();
  private readonly wrappers = new Map<Text, HTMLSpanElement>();
  private readonly splitGroups = new WeakSet<Element>();
  private readonly optionLabels = new WeakMap<HTMLOptionElement, string | null>();
  private readonly pending = new Set<Node>();
  private ready = false;
  private destroyed = false;
  private scheduled = false;

  constructor() {
    effect(() => {
      this.currency.selected();
      if (this.ready) for (const doc of this.documents.keys()) this.pending.add(doc.body);
      this.schedule();
    });
    afterNextRender(async () => {
      await this.application.whenStable();
      if (this.destroyed) return;
      this.ready = true;
      this.watch(this.document);
      const resize = (): void => { for (const doc of this.documents.keys()) this.pending.add(doc.body); this.schedule(); };
      this.document.defaultView?.addEventListener('resize', resize, { passive: true });
      this.destroyRef.onDestroy(() => this.document.defaultView?.removeEventListener('resize', resize));
    });
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      for (const doc of this.documents.keys()) this.unwatch(doc);
      this.frames.clear(); this.pending.clear(); this.wrappers.clear();
    });
  }

  private watch(doc: Document): void {
    const win = doc.defaultView;
    if (!win || !doc.body || this.documents.has(doc)) return;
    const observer = new win.MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') this.pending.add(record.target);
        else {
          for (const node of Array.from(record.addedNodes)) this.pending.add(node);
          if (record.removedNodes.length) this.pending.add(record.target);
        }
      }
      this.schedule();
    });
    const load: EventListener = event => {
      const frame = event.target as HTMLIFrameElement;
      if (frame?.tagName === 'IFRAME') this.watchFrame(frame);
    };
    const copy: EventListener = event => this.copyDisplayedPrices(doc, event as ClipboardEvent);
    this.documents.set(doc, { observer, load, copy });
    doc.addEventListener('load', load, true); doc.addEventListener('copy', copy);
    const style = doc.createElement('style'); style.dataset['xhCurrencyStyle'] = ''; style.textContent = STYLE; doc.head.appendChild(style);
    this.pending.add(doc.body); this.schedule();
    observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
    void doc.fonts?.ready.then(() => { if (this.documents.has(doc)) { this.pending.add(doc.body); this.schedule(); } });
  }

  private unwatch(doc: Document): void {
    const entry = this.documents.get(doc);
    entry?.observer.disconnect();
    if (entry) { doc.removeEventListener('load', entry.load, true); doc.removeEventListener('copy', entry.copy); }
    this.documents.delete(doc);
  }

  private watchFrame(frame: HTMLIFrameElement): void {
    try {
      const doc = frame.contentDocument, previous = this.frames.get(frame);
      if (previous && previous !== doc) this.unwatch(previous);
      if (!doc) { this.frames.delete(frame); return; }
      this.frames.set(frame, doc); this.watch(doc);
    } catch { /* Hosted payments and external widgets own their currency display. */ }
  }

  private schedule(): void {
    if (!this.ready || this.scheduled || this.destroyed) return;
    this.scheduled = true;
    this.document.defaultView?.requestAnimationFrame(() => {
      this.scheduled = false;
      if (this.destroyed) return;
      for (const entry of this.documents.values()) entry.observer.disconnect();
      const pending = [...this.pending]; this.pending.clear();
      for (const node of pending) if (node?.isConnected) this.process(node);
      for (const [node, wrapper] of this.wrappers) {
        if (!node.isConnected || !wrapper.isConnected) {
          if (!wrapper.textContent) wrapper.remove();
          this.wrappers.delete(node);
        }
      }
      for (const [frame, doc] of this.frames) {
        if (!frame.isConnected || !this.documents.has(frame.ownerDocument)) { this.unwatch(doc); this.frames.delete(frame); }
      }
      for (const [doc, entry] of this.documents) entry.observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
    });
  }

  private process(root: Node): void {
    const doc = root.ownerDocument;
    if (!doc) return;
    for (let parent = root.nodeType === 1 ? root as Element : root.parentElement; parent && parent !== doc.body; parent = parent.parentElement) {
      if (this.splitGroups.has(parent)) { root = parent; break; }
    }
    const element = root.nodeType === 1 ? root as Element : root.parentElement;
    const select = element?.closest('select');
    if (select && !select.closest('[data-currency-native]')) { this.inspectElement(select); return; }
    if (element?.closest(PRESERVE)) return;
    if (root.nodeType === 1) this.inspectElement(root as Element);
    const textNodes: Text[] = [];
    if (root.nodeType === 3) textNodes.push(root as Text);
    else {
      const walker = doc.createTreeWalker(root, 5, { acceptNode: node => {
        if (node.nodeType === 1) {
          const element = node as Element;
          if (element.tagName === 'SELECT' && !element.closest('[data-currency-native]')) this.inspectElement(element);
          return element.matches(PRESERVE) ? 2 : 1;
        }
        return 1;
      } });
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (node.nodeType === 1) this.inspectElement(node as Element);
        else textNodes.push(node as Text);
      }
    }
    const splitParents = new Set<Element>();
    for (const node of textNodes) {
      if (!node.parentElement || node.parentElement.closest(PRESERVE)) continue;
      const original = node.data;
      this.render(node, this.currency.text(original));
      if (/^\s*(?:₹|INR|Rs\.?|US\$|USD|\$)\s*$/i.test(original)) {
        let parent: Element | null = this.wrappers.get(node)?.parentElement || node.parentElement;
        for (let depth = 0; parent && depth < 3; depth++, parent = parent.parentElement) {
          if (parent.closest(PRESERVE) || (parent.textContent?.length || 0) > 120 || parent.querySelector('input,button,select,textarea')) break;
          if (moneyMatches(parent.textContent || '').length === 1) { splitParents.add(parent); break; }
        }
      }
    }
    for (const parent of splitParents) this.renderSplitPrice(parent);
  }

  private inspectElement(element: Element): void {
    if (element.tagName === 'IFRAME') this.watchFrame(element as HTMLIFrameElement);
    // A label changes the option's visible text without changing its value or
    // the canonical option text used by the standalone calculators.
    if (element.tagName === 'SELECT') {
      for (const option of Array.from((element as HTMLSelectElement).options)) {
        const savedLabel = this.optionLabels.has(option) ? this.optionLabels.get(option) : option.getAttribute('label');
        const original = savedLabel ?? option.textContent ?? '';
        const converted = this.currency.text(original);
        if (converted !== original) {
          if (!this.optionLabels.has(option)) this.optionLabels.set(option, option.getAttribute('label'));
          option.label = converted; option.dataset['xhCurrencyLabel'] = '';
        } else if (option.hasAttribute('data-xh-currency-label')) {
          if (savedLabel === null || savedLabel === undefined) option.removeAttribute('label'); else option.label = savedLabel;
          option.removeAttribute('data-xh-currency-label');
        }
      }
    }
  }

  private renderSplitPrice(parent: Element): void {
    const text = parent.textContent || '', match = moneyMatches(text)[0];
    if (!match || match.currency === this.currency.selected()) return;
    this.splitGroups.add(parent);
    const doc = parent.ownerDocument, walker = doc.createTreeWalker(parent, 4);
    const nodes: Text[] = []; let node: Node | null;
    while ((node = walker.nextNode())) nodes.push(node as Text);
    const replacements = [
      { start: match.start, end: match.numberStart, value: this.currency.selected() === 'INR' ? '₹' : '$' },
      { start: match.numberStart, end: match.end, value: currencyNumber(convertMoney(match.amount, match.currency, this.currency.selected()), this.currency.selected()) },
    ];
    let offset = 0;
    for (const textNode of nodes) {
      const start = offset, end = start + textNode.length; offset = end;
      let display = textNode.data;
      for (const replacement of [...replacements].reverse()) {
        const left = Math.max(start, replacement.start), right = Math.min(end, replacement.end);
        if (left >= right) continue;
        display = display.slice(0, left - start) + (replacement.start >= start ? replacement.value : '') + display.slice(right - start);
      }
      this.render(textNode, display);
    }
  }

  private render(node: Text, display: string): void {
    let wrapper = this.wrappers.get(node);
    if (node.data === display) {
      if (wrapper?.parentNode) { wrapper.replaceWith(node); this.wrappers.delete(node); }
      return;
    }
    const doc = node.ownerDocument;
    if (!wrapper || node.parentElement !== wrapper) {
      wrapper = doc.createElement('span'); wrapper.className = 'xh-money';
      node.parentNode?.insertBefore(wrapper, node); wrapper.appendChild(node); this.wrappers.set(node, wrapper);
    }
    const parent = wrapper.parentElement;
    if (!parent) return;
    const style = doc.defaultView!.getComputedStyle(parent);
    wrapper.style.setProperty('--xh-money-size', style.fontSize);
    wrapper.style.setProperty('--xh-money-line-height', style.lineHeight);
    wrapper.dataset['xhMoneyDisplay'] = display;
    // Generated visual text gets a single accessible name, rather than
    // announcing both the base amount and its converted presentation.
    wrapper.setAttribute('role', 'img'); wrapper.setAttribute('aria-label', display);
  }

  private copyDisplayedPrices(doc: Document, event: ClipboardEvent): void {
    const selection = doc.getSelection();
    if (!event.clipboardData || !selection?.rangeCount) return;
    const fragment = selection.getRangeAt(0).cloneContents();
    const converted = fragment.querySelectorAll<HTMLElement>('.xh-money');
    if (!converted.length) return;
    converted.forEach(element => element.replaceWith(doc.createTextNode(element.dataset['xhMoneyDisplay'] || '')));
    event.clipboardData.setData('text/plain', fragment.textContent || ''); event.preventDefault();
  }
}
