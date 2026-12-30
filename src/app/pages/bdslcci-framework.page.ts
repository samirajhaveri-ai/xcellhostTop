import { ChangeDetectionStrategy, Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import { SeoService } from '../core/seo.service';
import { InsightsSectionComponent } from '../sections/insights-section.component';
import { ServiceDefaultSectionsComponent } from '../sections/service-default-sections.component';

@Component({
  selector: 'xh-bdslcci-framework-page',
  standalone: true,
  imports: [InsightsSectionComponent, ServiceDefaultSectionsComponent],
  template: `
    <iframe
      #guide
      [src]="guideUrl"
      [title]="guideTitle"
      (load)="onGuideLoad(guide)"
    ></iframe>
    <xh-insights-section />
    <xh-service-default-sections
      name="BDSLCCI"
      [pageSlug]="slug"
      [closingOnly]="true" [includeInsights]="false"
    />
  `,
  styles: [`iframe { display: block; width: 100%; min-height: 600px; border: 0; }`],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BdslcciFrameworkPage implements OnDestroy {
  private readonly isInternational = inject(ActivatedRoute).snapshot.data['region'] === 'international';
  readonly slug = this.isInternational ? 'bdslcci-international-framework' : 'bdslcci-india-framework';
  readonly guideTitle = this.isInternational ? 'BDSLCCI International Framework Guide' : 'BDSLCCI India Framework Guide';
  readonly guideUrl = inject(DomSanitizer).bypassSecurityTrustResourceUrl(`/${this.slug}-content.html`);
  private cleanup?: () => void;

  constructor() {
    inject(SeoService).set(
      `${this.guideTitle} | XcellHost`,
      this.isInternational
        ? 'Explore BDSLCCI cybersecurity controls, certification levels and implementation for SMEs worldwide.'
        : 'Explore BDSLCCI cybersecurity controls, readiness and implementation for Indian MSMEs.',
      `/${this.slug}/`,
    );
  }

  onGuideLoad(frame: HTMLIFrameElement): void {
    this.cleanup?.();
    const guide = frame.contentDocument;
    const main = guide?.querySelector('main');
    if (!guide || !main) return;

    const header = frame.ownerDocument.querySelector('.xh-header');
    const toc = guide.getElementById('snToc');
    const sections = Array.from(toc?.querySelectorAll<HTMLAnchorElement>('a[href^="#"]') ?? [])
      .map(link => ({ link, section: guide.getElementById(link.hash.slice(1)) }));
    const headerBottom = () => Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
    const syncNavigation = () => {
      if (!toc) return;
      const offset = headerBottom() - frame.getBoundingClientRect().top;
      const threshold = offset + toc.offsetHeight + 16;
      const active = sections.reduce((last, { section }, index) =>
        section && section.getBoundingClientRect().top <= threshold ? index : last, -1,
      );
      toc.style.top = `${Math.max(0, offset)}px`;
      sections.forEach(({ link }, index) => link.classList.toggle('on', index === active));
    };
    const resize = () => {
      frame.style.height = `${Math.ceil(main.getBoundingClientRect().bottom)}px`;
      syncNavigation();
    };
    const scrollToSection = (section: HTMLElement) => {
      const top = window.scrollY + frame.getBoundingClientRect().top + section.getBoundingClientRect().top;
      const afterToc = toc && (toc.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING);
      const tocHeight = afterToc ? (toc?.offsetHeight ?? 0) : 0;
      window.scrollTo({
        top: top - headerBottom() - tocHeight - 8,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    };
    const followAnchor = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const section = link && guide.getElementById(link.hash.slice(1));
      if (!section) return;
      event.preventDefault();
      scrollToSection(section);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(main);
    guide.querySelectorAll<HTMLAnchorElement>('a[href^="https://"]:not([target]), a[href^="bdslcci-"][href$=".html"]:not([target])')
      .forEach(link => { link.target = '_top'; });
    guide.addEventListener('click', followAnchor);
    window.addEventListener('scroll', syncNavigation, { passive: true });
    resize();
    const initialSection = guide.getElementById(window.location.hash.slice(1));
    if (initialSection) scrollToSection(initialSection);

    this.cleanup = () => {
      observer.disconnect();
      guide.removeEventListener('click', followAnchor);
      window.removeEventListener('scroll', syncNavigation);
    };
  }

  ngOnDestroy(): void {
    this.cleanup?.();
  }
}
