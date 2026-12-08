import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SeoService } from '../core/seo.service';
import { ImportedInteractiveContentComponent } from '../sections/imported-interactive-content.component';
import { ServiceDefaultSectionsComponent } from '../sections/service-default-sections.component';

@Component({
  selector: 'xh-x9-certificate-page',
  standalone: true,
  imports: [ImportedInteractiveContentComponent, ServiceDefaultSectionsComponent],
  template: `
    <xh-imported-interactive-content source="x9-certificate" />
    <xh-service-default-sections name="X9 Certificate" pageSlug="x9-certificate" [closingOnly]="true" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class X9CertificatePage {
  constructor() {
    inject(SeoService).set(
      'X9 Certificate | XcellHost',
      'Explore DigiCert X9 certificates for mutual TLS, the DTCC readiness checker, and deployment guidance.',
      '/x9-certificate',
    );
  }
}
