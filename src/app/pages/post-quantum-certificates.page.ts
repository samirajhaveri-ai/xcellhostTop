import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SeoService } from '../core/seo.service';
import { ImportedInteractiveContentComponent } from '../sections/imported-interactive-content.component';
import { ServiceDefaultSectionsComponent } from '../sections/service-default-sections.component';

@Component({
  selector: 'xh-post-quantum-certificates-page',
  standalone: true,
  imports: [ImportedInteractiveContentComponent, ServiceDefaultSectionsComponent],
  template: `
    <xh-imported-interactive-content source="post-quantum-certificates" />
    <xh-service-default-sections
      name="Post Quantum Certificates"
      pageSlug="post-quantum-certificates"
      [closingOnly]="true"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostQuantumCertificatesPage {
  constructor() {
    inject(SeoService).set(
      'Post Quantum Certificates | XcellHost',
      'Explore ML-DSA certificates for private PKI, hybrid ML-KEM TLS, cryptographic inventory and migration planning.',
      '/post-quantum-certificates',
    );
  }
}
