import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { SeoService } from '../core/seo.service';

@Component({
  selector: 'xh-risk-monitoring-page',
  standalone: true,
  template: '<iframe #frame [src]="contentUrl" [title]="iframeTitle" scrolling="no" (load)="onLoad()"></iframe>',
  styles: [':host{display:block;width:100%}iframe{display:block;width:100%;min-height:720px;border:0}'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RiskMonitoringPage implements OnDestroy {
  @ViewChild('frame') private frame?: ElementRef<HTMLIFrameElement>;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly routeData = this.route.snapshot.data;
  private readonly sanitizer = inject(DomSanitizer);
  readonly contentUrl: SafeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
    `/${typeof this.routeData['riskContentFile'] === 'string' ? this.routeData['riskContentFile'] : 'risk-monitoring.html'}`,
  );
  iframeTitle = typeof this.routeData['riskTitle'] === 'string' ? this.routeData['riskTitle'] : 'Cyber Risk Monitoring';
  private observer?: ResizeObserver;
  private disposed = false;

  constructor() {
    const title = this.iframeTitle;
    const description = typeof this.routeData['riskDescription'] === 'string'
      ? this.routeData['riskDescription']
      : 'One live risk score across your systems, people, vendors and internet exposure, with priority fixes routed to the right owner.';
    inject(SeoService).set(`${title} | XcellHost`, description, this.router.url.split('?')[0]);
  }

  onLoad(): void {
    this.observer?.disconnect();
    const frame = this.frame?.nativeElement;
    const doc = frame?.contentDocument;
    const body = doc?.body;
    if (!frame || !doc || !body) return;
    const resize = () => { if (!this.disposed) frame.style.height = `${Math.ceil(body.scrollHeight) + 2}px`; };
    this.observer = new ResizeObserver(resize);
    this.observer.observe(body);
    resize();
    void doc.fonts.ready.then(resize);
    doc.addEventListener('click', event => {
      const anchor = (event.target as Element)?.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || anchor.target === '_blank') return;
      const href = anchor.getAttribute('href');
      if (href?.startsWith('/')) {
        event.preventDefault();
        void this.router.navigateByUrl(anchor.pathname + anchor.search + anchor.hash);
      }
    });
  }

  ngOnDestroy(): void { this.disposed = true; this.observer?.disconnect(); }
}
