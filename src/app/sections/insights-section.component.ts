import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ResourceVideoComponent } from '../shared/resource-video.component';
import { DatasheetCardComponent } from '../shared/datasheet-card.component';

import { BlogApiService, CmsBlogPost, CmsInsightResource } from '../core/blog-api.service';
import { RevealDirective } from '../shared/reveal.directive';
import { CASE_STUDIES } from '../data/case-studies.data';
import { CatalogService, slugify } from '../core/catalog.service';
import { CaseStudiesApiService } from '../core/case-studies-api.service';
import { caseStudiesForPage } from '../core/case-study-matching';
import { productVideosForPage, youtubeVideoId } from '../core/product-video-matching';
import { PRODUCT_VIDEOS } from '../data/products.data';
import { DatasheetRequestService } from '../core/datasheet-request.service';
import { datasheetForSlug, type ProductDatasheet } from '../data/product-datasheets.data';

export interface InsightVideo {
  title: string;
  src: SafeResourceUrl;
  poster?: string;
}

export interface InsightArticle {
  title: string;
  description: string;
  href: string;
  image: string;
  category: string;
  author: string;
}

/** Shared Insights carousel; service pages show only their assigned CMS posts. */
@Component({
  selector: 'xh-insights-section',
  standalone: true,
  imports: [RouterLink, RevealDirective, ResourceVideoComponent, DatasheetCardComponent],
  host: { style: 'display:contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="blogs" id="insights">
      <div class="wrap">
        <div class="sec-head insights-heading" xhReveal>
          <div class="eyebrow">Insights</div>
          <div class="insights-heading-row">
            <h2 [attr.style]="activeView() === 'blogs' ? 'text-transform: none !important' : null">{{ activeView() === 'videos' && videoProduct() ? 'See ' + videoProduct()!.name + ' in action' : viewCopy[activeView()].heading }}</h2>
            <p>{{ activeView() === 'videos' ? resolvedVideoDescription() : viewCopy[activeView()].description }}</p>
            <div class="insights-actions" role="group" aria-label="Insight resources">
              <button type="button" class="btn btn-ghost" [class.active]="activeView() === 'blogs'" [attr.aria-pressed]="activeView() === 'blogs'" aria-controls="insights-content" (click)="activeView.set('blogs')">Blogs</button>
              @if (showVideos()) {
                <button type="button" class="btn btn-ghost" [class.active]="activeView() === 'videos'" [attr.aria-pressed]="activeView() === 'videos'" aria-controls="insights-content" (click)="activeView.set('videos')">Videos</button>
              }
              @if (pageSlug() !== 'nvidia-h100' && pageSlug() !== 'acronis-xdr') {
                <button type="button" class="btn btn-ghost" [class.active]="activeView() === 'cases'" [attr.aria-pressed]="activeView() === 'cases'" aria-controls="insights-content" (click)="activeView.set('cases')">Case Studies</button>
              }
              <button type="button" class="btn btn-ghost" [class.active]="activeView() === 'datasheets'" [attr.aria-pressed]="activeView() === 'datasheets'" aria-controls="insights-content" (click)="activeView.set('datasheets')">Datasheet</button>
            </div>
          </div>
        </div>
        <div id="insights-content">
        @if (activeView() === 'blogs') {
        @if (posts().length) {
        <div class="blog-carousel" role="region" aria-roledescription="carousel" aria-label="Latest insights">
          <button class="blog-nav blog-nav-prev" type="button" aria-label="Previous insights" (click)="scrollCarousel(-1)">‹</button>
          <div class="blog-grid" #blogGrid>
          @for (post of posts(); track post.documentId; let first = $first) {
            <a class="bl" [class.feat]="first" [href]="'/insights/' + encodeURIComponent(post.slug) + '/'">
              @if (post.coverImageUrl) {
                <img
                  class="blog-cover"
                  [src]="post.coverImageUrl"
                  [alt]="post.coverImage?.alternativeText || post.title"
                />
              }
              <span class="bl-k">{{ post.category }}</span>
              <h3>{{ post.title }}</h3>
              <p>{{ post.description }}</p>
              <span class="bl-m">{{ post.author }} · {{ formatDate(post.date) }}</span>
            </a>
          }
          </div>
          <button class="blog-nav blog-nav-next" type="button" aria-label="Next insights" (click)="scrollCarousel(1)">›</button>
        </div>
        } @else if (articles().length) {
          <div class="resource-articles">
            @for (article of articles(); track article.href) {
              <a class="bl" [href]="article.href" target="_blank" rel="noopener noreferrer">
                <img class="blog-cover" [src]="article.image" alt="" loading="lazy" />
                <span class="bl-k">{{ article.category }}</span>
                <h3>{{ article.title }}</h3><p>{{ article.description }}</p>
                <span class="bl-m">{{ article.author }} · Read guide ↗</span>
              </a>
            }
          </div>
        } @else {
          <p class="insights-empty" role="status">{{ loading() ? 'Loading insights…' : 'New insights are on the way. Explore all insights for more guides and articles.' }}</p>
        }
        <div class="blog-cta">
          <button class="btn btn-ghost" id="allBlogs" routerLink="/insights">
            Browse Insights <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
        } @else if (activeView() === 'cases') {
          <div class="case-grid">
            @for (study of studies(); track study.id) {
              <a class="cs" [routerLink]="['/case-studies', study.id]" [attr.aria-label]="'Read case study: ' + study.metricLabel">
                <div class="cs-tag">{{ study.industry }} · {{ study.profile }}</div>
                <div class="cs-num">{{ study.metric.replace(' to ', ' → ') }}</div>
                <b>{{ study.metricLabel }}</b>
                <p>{{ study.summary }}</p>
                <div class="cs-foot">
                  @for (service of study.services; track service) {
                    <span>{{ service }}</span>
                  }
                </div>
              </a>
            }
          </div>
          @if (!studies().length) {
            <p class="insights-empty" role="status">No case studies are available for this page yet. Browse all case studies for more customer stories.</p>
          }
          <div class="cases-cta"><a class="btn btn-ghost" routerLink="/case-studies">View all Case Studies →</a></div>
        } @else {
          @if (activeView() === 'datasheets') {
            @if (featuredDatasheets().length) {
              <div class="case-grid">
                @for (sheet of featuredDatasheets(); track sheet.slug) {
                  <xh-datasheet-card [sheet]="sheet" />
                }
              </div>
              <div class="cases-cta">
                <a class="btn btn-ghost" routerLink="/insights" [queryParams]="{ tab: 'datasheets' }" fragment="insights-library">
                  View all Datasheets <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            } @else if (datasheet(); as sheet) {
              <xh-datasheet-card class="insights-datasheet" [sheet]="sheet" />
            } @else {
              <div class="insights-empty">
                <p>Contact our team for the latest product datasheets and technical specifications.</p>
                @if (!pageSlug().trim()) {
                  <button class="btn btn-ghost" type="button" (click)="requestDatasheet()">Request a datasheet</button>
                } @else {
                  <a class="btn btn-ghost" routerLink="/contact" [queryParams]="{ resource: 'datasheet', service: pageSlug() }">Request a datasheet</a>
                }
              </div>
            }
          } @else {
          <div class="insights-video-grid">
            @if (resolvedVideos(); as resources) {
              @for (video of resources; track video.src) {
                <article class="insights-video-card">
                  <div class="insights-video">
                    <xh-resource-video [src]="video.src" [title]="video.title" [poster]="video.poster || ''" />
                  </div>
                  <h3>{{ video.title }}</h3>
                </article>
              }
            } @else {
            <article class="insights-video-card">
              <div class="insights-video">
                <iframe src="https://www.youtube-nocookie.com/embed/eb8jyqFV6fM?rel=0&playsinline=1" title="Tally on Cloud video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
              </div>
              <h3>Tally on Cloud</h3>
            </article>
            <article class="insights-video-card">
              <div class="insights-video">
                <iframe src="https://www.youtube-nocookie.com/embed/a-Jy7VV13Do?rel=0&playsinline=1" title="Cloud Drive video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
              </div>
              <h3>Cloud Drive</h3>
            </article>
            <article class="insights-video-card">
              <div class="insights-video">
                <iframe src="https://www.youtube-nocookie.com/embed/rya4Q4IZniA?rel=0&playsinline=1" title="Cloud Backup video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
              </div>
              <h3>Cloud Backup</h3>
            </article>
            }
          </div>
          @if (resolvedVideos()?.length === 0) {
            <div class="insights-empty" role="status">
              <p>{{ videosLoading() ? 'Loading related videos…' : 'No videos are available for ' + (videoProduct()?.name || 'this page') + ' yet.' }}</p>
              @if (!videosLoading()) {
                <a class="btn btn-ghost" routerLink="/contact" [queryParams]="{ resource: 'demo', service: pageSlug() }">Request a demo</a>
              }
            </div>
          } @else {
            <div class="blog-cta"><a class="btn btn-ghost" [href]="videoLibraryUrl()">View all Videos →</a></div>
          }
        }
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .resource-articles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; max-width: 900px; margin: 0 auto; }
    .resource-articles .bl { min-width: 0; color: inherit; text-decoration: none; }
    @media (max-width: 640px) { .resource-articles { grid-template-columns: 1fr; } }
    .insights-empty { text-align: center; color: var(--slate); padding: 24px 16px; }
    .insights-datasheet { max-width: 380px; margin-inline: auto; }
    .blog-grid .bl { color: inherit; text-decoration: none; }
    .insights-heading { max-width: none; text-align: center; }
    .insights-heading .eyebrow::after { margin-left: auto; margin-right: auto; }
    .insights-heading-row { display: flex; flex-direction: column; align-items: center; gap: 16px; margin-bottom: 12px; }
    .insights-heading-row h2 { margin-bottom: 0; }
    .insights-heading p { max-width: 760px; margin: 0; }
    .insights-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; flex-shrink: 0; margin-top: 8px; }
    .insights-actions .btn { background: #fff; white-space: nowrap; }
    .insights-actions .btn.active { background: var(--blue); border-color: var(--blue); color: #fff; }
    .insights-video-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
    .insights-video-card { min-width: 0; overflow: hidden; border: 1px solid var(--line); border-radius: 16px; background: #fff; }
    .insights-video-card h3 { margin: 0; padding: 20px; font-family: var(--disp); font-size: 18px; color: var(--navy); }
    .insights-video { aspect-ratio: 16 / 9; background: var(--navy); }
    .insights-video iframe { display: block; width: 100%; height: 100%; border: 0; }
    .insights-actions .btn:focus-visible { outline: 2px solid var(--blue); outline-offset: 3px; }
    @media (max-width: 1000px) {
      .insights-video-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .insights-video-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 760px) {
      .insights-heading-row { gap: 16px; }
    }
  `,
})
export class InsightsSectionComponent {
  private readonly blogApi = inject(BlogApiService);
  private readonly catalog = inject(CatalogService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly caseStudiesApi = inject(CaseStudiesApiService);
  private readonly datasheetRequests = inject(DatasheetRequestService);
  private readonly allStudies = toSignal(this.caseStudiesApi.studies$, { initialValue: CASE_STUDIES });
  readonly pageSlug = input('');
  readonly useLatestIfEmpty = input(false);
  readonly featuredDatasheets = input<readonly ProductDatasheet[]>([]);
  readonly datasheet = computed(() => datasheetForSlug(this.pageSlug()));
  readonly showVideos = input(true);
  readonly videos = input<readonly InsightVideo[] | null>(null);
  readonly articles = input<readonly InsightArticle[]>([]);
  readonly videoDescription = input('');
  readonly videoLibraryUrl = input('https://www.youtube.com/@XcellHostCloudServices');
  readonly pageAliases = input<readonly string[]>([]);
  readonly caseStudyLimit = input<number | null>(null);
  readonly videoProduct = computed(() => {
    const entry = this.catalog.entryBySlug(slugify(this.pageSlug()));
    return entry ?? null;
  });
  private readonly channelVideos = signal<readonly CmsInsightResource[]>([]);
  readonly videosLoading = signal(false);
  readonly resolvedVideoDescription = computed(() => this.videoDescription() || (this.videoProduct()
    ? `Watch walkthroughs and explainers for ${this.videoProduct()!.name}.`
    : this.viewCopy.videos.description));
  readonly resolvedVideos = computed<readonly InsightVideo[] | null>(() => {
    const explicit = this.videos();
    if (explicit !== null) return explicit;
    const app = this.videoProduct();
    if (!app) return null;
    const sources = this.catalog.rich(app.name)?.v ?? PRODUCT_VIDEOS[app.name] ?? [];
    const candidates = [
      ...sources.map((source, index) => ({
        title: `${app.name} — ${index === 0 ? 'Product Intro' : 'Use Cases'}`,
        source, poster: '',
      })),
      ...productVideosForPage(this.channelVideos(), this.pageSlug(), app.name).map(video => ({
        title: video.title, source: video.videoUrl || '', poster: video.coverImageUrl || '',
      })),
    ];
    const seen = new Set<string>();
    return candidates.flatMap(video => {
      const id = youtubeVideoId(video.source);
      if (!id || seen.has(id)) return [];
      seen.add(id);
      return [{
        title: video.title,
        src: this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`),
        poster: video.poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      }];
    });
  });
  private readonly allPosts = signal<readonly CmsBlogPost[]>([]);
  readonly loading = signal(true);
  readonly encodeURIComponent = encodeURIComponent;
  readonly posts = computed(() => {
    const slugs = [this.pageSlug(), ...this.pageAliases()]
      .map(value => value.trim().toLowerCase().replace(/^\/+|\/+$/g, '')).filter(Boolean);
    const matches = this.allPosts().filter(post => {
      if (!slugs.length) return true;
      const assigned = (post.relatedPages ?? '').split(',')
        .map(value => value.trim().toLowerCase().replace(/^\/+|\/+$/g, '')).filter(Boolean);
      const productSlug = slugify(post.product?.trim() || post.category);
      return assigned.length ? assigned.some(slug => slugs.includes(slug)) : slugs.includes(productSlug);
    }).slice(0, 5);
    return !matches.length && this.useLatestIfEmpty() ? this.allPosts().slice(0, 5) : matches;
  });
  readonly activeView = signal<'blogs' | 'cases' | 'videos' | 'datasheets'>('blogs');
  readonly viewCopy = {
    datasheets: {
      heading: 'Product details at a glance',
      description: 'Explore features, specifications and deployment requirements for XcellHost solutions.',
    },
    blogs: {
      heading: 'Fresh Perspectives For Smarter IT Decisions',
      description: 'Explore practical guides and expert insights on cloud, cybersecurity and Indian compliance to help your business move forward.',
    },
    videos: {
      heading: 'See our cloud solutions in action',
      description: 'Watch product walkthroughs and quick explainers to discover how Tally on Cloud, Cloud Drive and Cloud Backup can simplify your day.',
    },
    cases: {
      heading: 'Real businesses. Measurable results.',
      description: 'Discover how businesses use XcellHost to protect their data, reduce downtime and make everyday operations simpler.',
    },
  } as const;
  readonly studies = computed(() => {
    const pages = [this.pageSlug(), ...this.pageAliases()].filter(value => value.trim());
    const identities = pages.flatMap(page => {
      const pageKey = slugify(page.trim().replace(/^\/+|\/+$/g, ''));
      const title = this.catalog.entryBySlug(pageKey)?.name ?? page;
      return [page, title, ...(this.catalog.rich(title)?.alias ?? [])];
    });
    const matchingStudies = caseStudiesForPage(this.allStudies(), identities);
    const limit = this.caseStudyLimit();
    return limit === null ? matchingStudies : matchingStudies.slice(0, Math.max(0, limit));
  });
  @ViewChild('blogGrid') private blogGrid?: ElementRef<HTMLElement>;

  constructor() {
    // Fetch channel uploads only when an SMB Tools or VPS product's Videos view is opened.
    effect(onCleanup => {
      if (!this.videoProduct() || this.videos() !== null || !this.showVideos() || this.activeView() !== 'videos') return;
      this.videosLoading.set(true);
      const subscription = this.blogApi.videos$.subscribe({
        next: videos => { this.channelVideos.set(videos); this.videosLoading.set(false); },
        error: () => { this.channelVideos.set([]); this.videosLoading.set(false); },
      });
      onCleanup(() => { subscription.unsubscribe(); this.videosLoading.set(false); });
    });
    this.blogApi.posts$.pipe(takeUntilDestroyed()).subscribe({
      next: (posts) => { this.allPosts.set(posts); this.loading.set(false); },
      error: () => { this.allPosts.set([]); this.loading.set(false); },
    });
  }

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
      new Date(`${value}T00:00:00`)
    );
  }

  scrollCarousel(direction: number): void {
    this.blogGrid?.nativeElement.scrollBy({ left: direction * 331, behavior: 'smooth' });
  }

  requestDatasheet(): void {
    this.datasheetRequests.ask(this.pageSlug());
  }
}
