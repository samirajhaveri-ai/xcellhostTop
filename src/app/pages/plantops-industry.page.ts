import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OverlayService } from '../core/overlay.service';
import { SeoService } from '../core/seo.service';
import { PLANTOPS_INDUSTRIES, PLANTOPS_INDUSTRY_GROUPS, PlantOpsIndustry, plantOpsIndustryPath } from '../data/plantops-industries.data';
import { CallbackTopicService } from '../overlays/callback-topic.service';

@Component({
  selector: 'xh-plantops-industry-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './plantops-industry.page.html',
  styleUrl: './plantops-industry.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlantopsIndustryPage {
  private readonly route = inject(ActivatedRoute);
  private readonly topics = inject(CallbackTopicService);
  private readonly overlays = inject(OverlayService);
  private readonly element: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  readonly industries = PLANTOPS_INDUSTRIES;
  readonly groups = PLANTOPS_INDUSTRY_GROUPS;
  readonly path = plantOpsIndustryPath;
  readonly industry = this.industries.find(industry => industry.slug === this.route.snapshot.data['plantopsIndustrySlug']);
  readonly query = signal('');
  readonly group = signal('all');
  readonly filtered = computed(() => {
    const terms = this.query().trim().toLowerCase().split(/\s+/).filter(Boolean);
    return this.industries.filter(industry => {
      const searchable = [industry.name, industry.summary, ...industry.assets].join(' ').toLowerCase();
      return (this.group() === 'all' || industry.group === this.group()) && terms.every(term => searchable.includes(term));
    });
  });
  readonly related = this.industry ? this.industries.filter(industry => industry.group === this.industry!.group && industry.slug !== this.industry!.slug).slice(0, 3) : [];

  constructor() {
    inject(SeoService).set(
      this.industry ? `PlantOps360 for ${this.industry.name} | XcellHost` : 'PlantOps360 Industries | Maintenance Software | XcellHost',
      this.industry?.summary ?? 'Explore PlantOps360 maintenance software for 20 industries. Find equipment workflows, maintenance priorities and industry-specific demos through XcellHost.',
      this.path(this.industry?.slug),
    );
    afterNextRender(() => {
      if (this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          entry.target.classList.add('industry-entered');
          observer.unobserve(entry.target);
        }
      }, { threshold: .08 });
      this.element.nativeElement.querySelectorAll('[data-industry-reveal]').forEach(element => observer.observe(element));
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  groupFor(id: string) { return this.groups.find(group => group.id === id)!; }
  search(event: Event): void { this.query.set((event.target as HTMLInputElement).value); }
  clear(): void { this.query.set(''); this.group.set('all'); }
  bookDemo(industry = this.industry): void {
    this.topics.ask(industry ? `PlantOps360 — ${industry.name} — Industry demo` : 'PlantOps360 — Industry consultation');
    this.overlays.open('callback');
  }
}
