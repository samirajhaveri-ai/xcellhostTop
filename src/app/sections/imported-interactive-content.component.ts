import { Component, ElementRef, Input, OnDestroy, ViewChild, inject } from '@angular/core';
import { AfterViewInit, OnChanges, signal } from '@angular/core';
import { DomSanitizer, SafeHtml, SafeResourceUrl } from '@angular/platform-browser';
import { CartService } from '../core/cart.service';
import { DocRequestService } from '../core/doc-request.service';
import { LeadService } from '../core/lead.service';
import { OverlayService } from '../core/overlay.service';
import { CallbackTopicService } from '../overlays/callback-topic.service';
import { useScrollingSectionNavigation } from './section-navigation-flow';
import { installImportedJourneyLayout } from './imported-journey-layout';
import { IDENTITY_SECURITY_PAGES, IdentitySecuritySource } from '../data/identity-security-pages.data';

type InteractiveContentSource =
  | 'devsecops' | 'cloudops' | 'dataops'
  | 'national-industrial-corridor-development-programme'
  | 'github-services'
  | 'gitlab-services'
  | 'edge-cloud-platform'

  | 'microsoft-365-governance'
  | 'azure-ai-foundry-copilot-studio'
  | 'cloud-native-security-platform'
  | 'digital-twin'
  | 'dpdp-compliance-platform'
  | 'ai-workers'

  | 'enterprise-dpdp-platform'
  | 'cyber-insurance-for-businesses'
  | 'cyber-insurance-for-individuals'
  | 'cyber-insurance-for-executives'
  | 'urban-cooperative-banks-go-to-market-strategy'

  | 'openshift-as-a-service'
  | 'all-cloudflare-products'
  | 'qualys-services'
  | 'patch-mgmt-as-a-service'
  | 'cloud-disaster-recovery-smb'
  | 'druva-licensing-guide'
  | 'veeam-licensing-guide'
  | 'acronis-licensing-guide'
  | 'microsoft-csp-licensing-guide'
  | 'microsoft-365-licensing-guide'
  | 'ai-app-builder'
  | 'ai-ide-lab'
  | 'ai-training-for-lawyer'
  | 'dedicated-servers-usa'
  | 'dedicated-servers-europe'
  | 'dedicated-servers-india'
  | 'bare-metal-servers'
  | 'acronis-cyber-platform'
  | 'blockchain-as-a-service'
  | 'ai-as-a-service'
  | 'aiops-as-a-service'
  | 'hardware-security-module'
  | 'cloud-hardware-security-module'
  | 'cyber-range-as-a-service'
  | 'amd-mi300'
  | 'ai-vector-database'
  | 'applied-blockchain-security'
  | 'enterprise-rag-as-a-service'
  | 'agriculture-cloud'
  | 'bfsi-cloud'
  | 'industrial-park-digital-transformation'
  | 'microsoft-365-security-assessment'
  | 'google-security-assessment'
  | 'email-encryption'
  | 'enterprise-dmarc'
  | 'email-security-smb'
  | 'media-and-entertainment'
  | 'retail-cloud'
  | 'healthcare-cloud'
  | 'government-cloud'
  | 'higher-education-cloud'
  | 'construction-cloud'
  | 'pharmaceutical-cloud'
  | 'logistics-cloud'
  | 'hospitality-cloud'
  | 'manufacturing-cloud'
  | 'insurance-cloud'
  | 'smb-cloud'
  | 'web3-blockchain-infrastructure'
  | 'phishing-incident-response'
  | 'security-awareness-lms'
  | 'email-signature'
  | 'staff-augmentation'
  | 'amd-epyc-cpu-comparison'
  | 'nvidia-server-gpu-comparison'
  | 'cloud-disaster-recovery-smb-opening'
  | 'cloud-disaster-recovery-smb-faq'
  | 'ai-training-live-online'
  | 'ai-training-educators'
  | 'ai-adoption-framework'
  | 'asset-tokenization-platform' | 'fractional-chief-ai-officer'
  | 'smb-cloud-desktop'

  | 'ai-factory'

  | IdentitySecuritySource
  | 'acronis-cyber-intelligence' | 'acronis-cyber-frame' | 'acronis-workflow-automation'
  | 'microsoft-defender'
  | 'mobile-app-security'
  | 'data-center-build-services'
  | 'vcio-as-a-service'
  | 'vcto-as-a-service'
  | 'vciso-as-a-service'
  | 'vcaio-as-a-service'
  | 'managed-identity-service'
  | 'vcio-why'
  | 'entra-id-backup'
  | 'ca-cloud'
  | 'cloud-object-storage'
  | 'microsoft-agent-365'
  | 'register-a-domain-name'
  | 'media-kit'
  | 'faceoff-privacy-in-a-box'
  | 'faceoff-security-in-a-box'
  | 'career-handbook'
  | 'secure-file-transfer'
  | 'eccouncil-services'
  | 'podcast-catalog'
  | 'nigeria-ndpa'
  | 'digicert-catalogue'
  | 'microsoft-services'
  | 'digicert-services'
  | 'geotrust-services'
  | 'sectigo-services'
  | 'kaspersky-services'
  | 'sentinelone-services'
  | 'opentext-services'
  | 'cybird-services'
  | 'fortinet-services'
  | 'hpe-services'
  | 'all-paloalto-products'
  | 'vietnam-go-to-market-strategy'
  | 'poland-go-to-market-strategy'
  | 'europe-go-to-market-strategy'
  | 'uk-go-to-market-strategy'
  | 'saudi-arabia-go-to-market-strategy'
  | 'rwanda-go-to-market-strategy'
  | 'new-zealand-go-to-market-strategy'
  | 'canada-go-to-market-strategy'
  | 'tanzania-go-to-market-strategy'
  | 'singapore-go-to-market-strategy'
  | 'malaysia-go-to-market-strategy'
  | 'australia-go-to-market-strategy'
  | 'uae-go-to-market-strategy'
  | 'south-africa-go-to-market-strategy'
  | 'india-go-to-market-strategy'
  | 'germany-go-to-market-strategy'
  | 'usa-go-to-market-strategy'
  | 'nigeria-go-to-market-strategy'
  | 'hungary-go-to-market-strategy'
  | 'indonesia-go-to-market-strategy'
  | 'nvidia-rtx-pro-4500-blackwell'
  | 'cambodia-go-to-market-strategy'
  | 'mauritius-go-to-market-strategy'
  | 'ethiopia-go-to-market-strategy'
  | 'sweden-go-to-market-strategy'
  | 'finland-go-to-market-strategy'
  | 'ssl-tools'
  | 'endpoint-security'
  | 'web-application-firewall'
  | 'directconnect'
  | 'cloudconnect'
  | 'public-ip'
  | 'bandwidth'
  | 'network-security'
  | 'akamai-cloud'
  | 'smime-certificates'
  | 'ip-address-mgmt-ipam'
  | 'data-security-posture-mgmt'
  | 'commvault-overview'
  | 'smb-digital-transformation'
  | 'b2b-data-enrichment'
  | 'naam-ai-caller-id'
  | 'website-design-packages'
  | 'spain-go-to-market-strategy'
  | 'senegal-go-to-market-strategy'
  | 'angola-go-to-market-strategy'
  | 'fiji-go-to-market-strategy'
  | 'trinidad-and-tobago-go-to-market-strategy'
  | 'russia-go-to-market-strategy'
  | 'france-go-to-market-strategy'
  | 'japan-go-to-market-strategy'
  | 'ghana-go-to-market-strategy'
  | 'kenya-go-to-market-strategy'
  | 'veeam-services'
  | 'dell-services'
  | 'oracle-cloud-services'
  | 'ibm-multicloud-services'
  | 'dpo-genie365-services'
  | 'ai-training-integrated-program' | 'ai-training-medical-doctors' | 'ai-training-insurance-professionals'
  | 'smart-manufacturing'
  | 'ai-training-chartered-accountants'
  | 'ai-training-bankers'
  | 'ai-training-government-psu'

  | 'acronis-ai-solution' | 'acronis-cyberfit-score' | 'acronis-ransomware-warranty'
  | 'azure-services' | 'aws-services'
  | 'certificate-lifecycle-management-platforms'
  | 'autoinstall-ssl-for-web-hosts'
  | 'autoinstall-ssl-for-linux-and-windows'

  | 'resilience-operations' | 'cloud-operations' | 'database-operations' | 'network-operations' | 'security-operations' | 'workspace-operations'


  | 'waap-as-a-service'


  | 'digicert-content-trust-manager' | 'digicert-ai-trust-manager' | 'digicert-dns' | 'digicert-quantum-central'
  | 'post-quantum-certificates' | 'x9-certificate'
  | 'brand-monitoring-and-takedown' | 'attack-surface-monitoring' | 'ai-soc'

  | 'threat-intelligence'
  | 'cyber-security-audit'
  | 'third-party-risk-management'
  | 'managed-bug-bounty'
  | 'ot-assessment'
  | 'blue-team-assessment'
  | 'red-team-assessment'
  | 'cloud-security-assessment'
  | 'digital-risk-monitoring'
  | 'purple-team-assessment'
  | 'breach-and-attack-simulation'

  | 'office-365-e1-nonprofit'
  | 'teams-essentials-frontline'
  | 'office-365-e5'
  | 'microsoft-365-f1'
  | 'microsoft-365-e5'
  | 'microsoft-365-e3'
  | 'office-365-e1' | 'office-365-e3' | 'office-365-f3' | 'microsoft-365-f3' | 'office-365-e3-nonprofit' | 'microsoft-365-business-premium-nonprofit' | 'microsoft-365-e3-nonprofit' | 'microsoft-365-f3-nonprofit' | 'microsoft-365-e5-nonprofit'
  | 'hybrid-cloud' | 'co-location-services' | 'global-cloud'
  | 'hybrid-cloud-service'
  | 'edge-cloud'
  | 'iot-cloud'
  | 'cdn-cloud'
  | 'email-security-enterprise'
  | 'red-hat'
  | 'sitelock'
  | 'ssl-installation-service'
  | 'acronis-ot'
  | 'whats-new'
  | 'fortinet-fortigate'
  | 'sql-server-comparison'
  | 'windows-server-comparison'
  | 'teamviewer'
  | 'anydesk'
  | 'sap-s4-hana-private-cloud'
  | 'sap-b1-cloud'
  | 'sap-hosting'
  | 'cloud-desktop-enterprise-vdi'
  | 'accops-digital-workspace'
  | 'accops-hyworks' | 'accops-hysecure' | 'accops-hyid' | 'accops-hylabs' | 'accops-hydesk' | 'more-from-accops'
  | 'ai-identity-security' | 'ai-security-platform' | 'ai-security-audit' | 'ai-security-assessment' | 'ai-red-teaming-services'
  | 'managed-gws' | 'managed-mdm' | 'managed-intune-services' | 'managed-phishing-simulation'
  | 'power-pages' | 'power-apps' | 'power-automate' | 'power-bi'
  | 'cpanel-control-panel' | 'plesk-control-panel' | 'webuzo-control-panel' | 'cloudlinux' | 'plesk-servers' | 'cpanel-servers'
  | 'managed-microsoft-sentinel'
  | 'sage-300-hosting'
  | 'sage-x3-hosting'
  | 'virtual-networks'
  | 'virtual-firewalls'
  | 'virtual-load-balancer'
  | 'gcc-cloud'
  | 'scrutiny-dlp'
  | 'scrutiny-edr'
  | 'sap-on-aws'
  | 'sap-on-gcp'
  | 'sap-on-azure'
  | 'developer-page'
  | 'cybird'
  | 'cybird-sections'

  | 'veritas'

  | 'inference-page'
  | 'vps-page'
  | 'sectigo-detail'
  | 'sectigo-catalogue'
  | 'sectigo-supplied'
  | 'project-server'
  | 'microsoft-viva'
  | 'microsoft-visio'
  | 'genian-nac'
  | 'wordpress-vps' | 'wordpress-vps-hero' | 'general-compute' | 'general-compute-hero' | 'bio-link' | 'bio-link-hero' | 'cpanel' | 'cpanel-hero' | 'acronis-ai' | 'acronis-ai-hero' | 'openclaw' | 'openclaw-hero' | 'kubernetes' | 'podcasts' | 'deepcall' | 'workspace' | '47-day-ssl' | '47-day-ssl-hero' | 'direct-backup' | 'direct-backup-hero' | 'druva' | 'druva-hero'
  | 'rapidssl' | 'sectigo' | 'sectigo-ev' | 'mark' | 'website-security'
  | 'certificate-management' | 'code-signing-certificates' | 'email-signing-certificates'
  | 'consulting' | 'digicert-standard-ssl' | 'digicert-ev-ssl'
  | 'digicert-multi-domain-ssl' | 'ssl-detail' | 'managed-pki' | 'managed-pki-hero' | 'private-ca' | 'private-ca-hero' | 'iot-pki' | 'iot-pki-hero' | 'iot-device-certificates' | 'iot-device-certificates-hero' | 'cloud-code-signing' | 'cloud-code-signing-hero' | 'clm-solutions' | 'clm-solutions-hero' | 'matter-dac' | 'matter-dac-hero' | 'pki-software' | 'pki-software-hero' | 'windows-365' | 'windows-365-hero';

@Component({
  selector: 'xh-imported-interactive-content',
  standalone: true,
  host: { '[class.openclaw-page-content]': "source === 'openclaw' || source === 'cpanel'" },
  template: `@if (source === 'cybird' || source === 'veritas') {
    <iframe #frame [srcdoc]="embeddedDocument()" [title]="contentTitle"
      scrolling="no" (load)="onLoad($event)"></iframe>
  } @else {
    <iframe #frame [style.min-height.px]="source.endsWith('-hero') ? 0 : 600"
      [src]="contentUrl" [title]="contentTitle" scrolling="no" (load)="onLoad($event)"></iframe>
  }`,
  styles: [`:host{display:block}iframe{display:block;width:100%;min-height:600px;border:0}`],
})
export class ImportedInteractiveContentComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() source: InteractiveContentSource = 'kubernetes';
  @Input() consultingSlug = '';
  @Input() sslSlug = '';
  @Input() vpsSlug = '';
  @Input() sectigoSlug = '';
  @Input() inferenceSlug = '';
  @Input() developerSlug = '';
  private readonly developerSlugs = new Set(['openstack-api', 'terraform-provider', 's3-object-storage-api', 'openstack-cli', 'openstack-credentials', 'kubernetes-api']);
  private readonly inferenceSlugs = new Set(['serverless-inference', 'dedicated-inference', 'model-catalog', 'model-directory']);
  private readonly sectigoSlugs = new Set(['sectigo-ssl', 'sectigo-ov-ssl-wildcard', 'sectigo-ov-ssl', 'sectigo-acme-certificate-as-a-service', 'sectigo-ssl-wildcard', 'sectigo-ssl-multi-domain-ucc', 'sectigo-ov-ssl-multi-domain-wildcard', 'sectigo-ov-ssl-multi-domain-ucc', 'sectigo-ev-ssl-multi-domain-ucc', 'sectigo-ev-ssl']);
  private readonly vpsSlugs = new Set(['wordpress-vps', 'windows-vps', 'vps-usa', 'vps-netherlands', 'vps-india', 'vps-hosting', 'openclaw-vps', 'n8n-vps', 'cpanel-vps']);

  private readonly sanitizer = inject(DomSanitizer);
  readonly embeddedDocument = signal<SafeHtml | null>(null);
  private embeddedSource: 'cybird' | 'veritas' | null = null;
  private readonly overlay = inject(OverlayService);
  private readonly docs = inject(DocRequestService);
  private readonly topics = inject(CallbackTopicService);
  private readonly cart = inject(CartService);
  private readonly leads = inject(LeadService);
  private readonly safeUrls = new Map<string, SafeResourceUrl>();
  private readonly consultingUrls: Record<string, string> = {
    'managed-grc': '/imported-consulting-managed-grc.html',
    'iso-27001-consulting': '/imported-consulting-iso-27001.html',
    'iso-20000-itsm': '/imported-consulting-iso-20000.html',
    'iso-27017-cloud-infosec': '/imported-consulting-iso-27017.html',
    'iso-22301-bmc': '/imported-consulting-iso-22301.html',
    'iso-27018-pii-public-cloud': '/imported-consulting-iso-27018.html',
    'iso-42001ai-risk': '/imported-consulting-iso-42001.html',
    'soc-1-cunsulting': '/imported-consulting-soc-1.html',
    'soc-2-cunsulting': '/imported-consulting-soc-2.html',
    'pci-consulting': '/imported-consulting-pci-dss.html',
  };
  private readonly sslSlugs = new Set([
    'digicert-ev-multi-domain-ssl', 'digicert-wildcard-ssl',
    'digicert-secure-site-ev-ssl', 'digicert-secure-site-multi-domain-ssl',
    'digicert-secure-site-wildcard-ssl', 'digicert-secure-site-pro-ssl',
    'digicert-secure-site-pro-ev-ssl',
  ]);
  private readonly sourceUrls: Record<
    Exclude<InteractiveContentSource, 'consulting' | 'ssl-detail' | 'vps-page' | 'sectigo-detail' | 'sectigo-supplied' | 'inference-page' | 'developer-page'>,
    string
  > = {
    'ai-workers': '/imported-ai-workers.html',
    'digital-twin': '/imported-digital-twin.html',
    'cloud-native-security-platform': '/imported-cloud-native-security-platform.html',
    'azure-ai-foundry-copilot-studio': '/imported-azure-ai-foundry-copilot-studio.html',
    'microsoft-365-governance': '/imported-microsoft-365-governance.html',
    'dpdp-compliance-platform': '/imported-dpdp-compliance-platform.html',
    'druva-licensing-guide': '/imported-druva-licensing-guide.html',
    'veeam-licensing-guide': '/imported-veeam-licensing-guide.html',
    'acronis-licensing-guide': '/imported-acronis-licensing-guide.html',
    'microsoft-csp-licensing-guide': '/imported-microsoft-csp-licensing-guide.html',
    'microsoft-365-licensing-guide': '/imported-microsoft-365-licensing-guide.html',
    'urban-cooperative-banks-go-to-market-strategy': '/imported-urban-cooperative-banks-go-to-market-strategy.html',
    'cyber-insurance-for-businesses': '/imported-cyber-insurance-for-businesses.html',
    'cyber-insurance-for-individuals': '/imported-cyber-insurance-for-individuals.html',
    'cyber-insurance-for-executives': '/imported-cyber-insurance-for-executives.html',
    'enterprise-dpdp-platform': '/imported-enterprise-dpdp-platform.html',
    'cloud-disaster-recovery-smb': '/imported-cloud-disaster-recovery-smb.html',
    'cloud-disaster-recovery-smb-faq': '/imported-cloud-disaster-recovery-smb-faq.html',
    'cloud-disaster-recovery-smb-opening': '/imported-cloud-disaster-recovery-smb-opening.html',
    'ai-training-live-online': '/imported-ai-training-live-online.html',
    'ai-training-educators': '/imported-ai-training-educators.html',
    'ai-adoption-framework': '/imported-ai-adoption-framework.html',
    'asset-tokenization-platform': '/imported-asset-tokenization-platform.html',
    'fractional-chief-ai-officer': '/imported-fractional-chief-ai-officer.html',
    'office-365-e1-nonprofit': '/imported-office-365-e1-nonprofit.html',
    'teams-essentials-frontline': '/imported-teams-essentials-frontline.html',
    'office-365-e5': '/imported-office-365-e5.html',
    'microsoft-365-f1': '/imported-microsoft-365-f1.html',
    'microsoft-365-e5': '/imported-microsoft-365-e5.html',
    'microsoft-365-e3': '/imported-microsoft-365-e3.html',
    'office-365-e1': '/imported-office-365-e1.html',
    'office-365-e3': '/imported-office-365-e3.html',
    'office-365-f3': '/imported-office-365-f3.html',
    'microsoft-365-f3': '/imported-microsoft-365-f3.html',
    'office-365-e3-nonprofit': '/imported-office-365-e3-nonprofit.html',
    'microsoft-365-business-premium-nonprofit': '/imported-microsoft-365-business-premium-nonprofit.html',
    'microsoft-365-e3-nonprofit': '/imported-microsoft-365-e3-nonprofit.html',
    'microsoft-365-f3-nonprofit': '/imported-microsoft-365-f3-nonprofit.html',
    'microsoft-365-e5-nonprofit': '/imported-microsoft-365-e5-nonprofit.html',
    'purple-team-assessment': '/imported-purple-team.html',
    'breach-and-attack-simulation': '/imported-breach-and-attack-simulation.html',
    'microsoft-defender': '/imported-microsoft-defender.html',
    'mobile-app-security': '/imported-mobile-app-security.html',
    'data-center-build-services': '/imported-data-center-build-services.html',
    'vcio-as-a-service': '/imported-vcio-as-a-service.html',
    'vcto-as-a-service': '/imported-vcto-as-a-service.html',
    'ai-app-builder': '/imported-ai-app-builder.html',
    'ai-ide-lab': '/imported-ai-ide-lab.html',
    'ai-training-for-lawyer': '/imported-ai-training-for-lawyer.html',
    'dedicated-servers-usa': '/imported-dedicated-servers-usa.html',
    'dedicated-servers-europe': '/imported-dedicated-servers-europe.html',
    'dedicated-servers-india': '/imported-dedicated-servers-india.html',
    'bare-metal-servers': '/imported-bare-metal-servers.html',
    'acronis-cyber-platform': '/imported-acronis-cyber-platform.html',
    'blockchain-as-a-service': '/imported-blockchain-as-a-service.html',
    'ai-as-a-service': '/imported-ai-as-a-service.html',
    'aiops-as-a-service': '/imported-aiops-as-a-service.html',
    'hardware-security-module': '/imported-hardware-security-module.html',
    'cloud-hardware-security-module': '/imported-cloud-hardware-security-module.html',
    'cyber-range-as-a-service': '/imported-cyber-range-as-a-service.html',
    'amd-mi300': '/imported-amd-mi300.html',
    'ai-vector-database': '/imported-ai-vector-database.html',
    'applied-blockchain-security': '/imported-applied-blockchain-security.html',
    'enterprise-rag-as-a-service': '/imported-enterprise-rag-as-a-service.html',
    'bfsi-cloud': '/imported-bfsi-cloud.html',
    'industrial-park-digital-transformation': '/imported-industrial-park-digital-transformation.html',
    'microsoft-365-security-assessment': '/imported-microsoft-365-security-assessment.html',
    'google-security-assessment': '/imported-google-security-assessment.html',
    'email-encryption': '/imported-email-encryption.html',
    'enterprise-dmarc': '/imported-enterprise-dmarc.html',
    'email-security-smb': '/imported-email-security-smb.html',
    'media-and-entertainment': '/imported-media-and-entertainment.html',
    'retail-cloud': '/imported-retail-cloud.html',
    'agriculture-cloud': '/imported-agriculture-cloud.html',
    'healthcare-cloud': '/imported-healthcare-cloud.html',
    'government-cloud': '/imported-government-cloud.html',
    'higher-education-cloud': '/imported-higher-education-cloud.html',
    'construction-cloud': '/imported-construction-cloud.html',
    'pharmaceutical-cloud': '/imported-pharmaceutical-cloud.html',
    'logistics-cloud': '/imported-logistics-cloud.html',
    'hospitality-cloud': '/imported-hospitality-cloud.html',
    'manufacturing-cloud': '/imported-manufacturing-cloud.html',
    'insurance-cloud': '/imported-insurance-cloud.html',
    'smb-cloud': '/imported-smb-cloud.html',
    'web3-blockchain-infrastructure': '/imported-web3-blockchain-infrastructure.html',
    'phishing-incident-response': '/imported-phishing-incident-response.html',
    'security-awareness-lms': '/imported-security-awareness-lms.html',
    'email-signature': '/imported-email-signature.html',
    'staff-augmentation': '/imported-staff-augmentation.html',
    'amd-epyc-cpu-comparison': '/imported-amd-epyc-cpu-comparison.html',
    'nvidia-server-gpu-comparison': '/imported-nvidia-server-gpu-comparison.html',
    'vciso-as-a-service': '/imported-vciso-as-a-service.html',
    'vcaio-as-a-service': '/imported-vcaio-as-a-service.html',
    'managed-identity-service': '/imported-managed-identity-service.html',
    'vcio-why': '/imported-vcio-why.html',
    'entra-id-backup': '/imported-entra-id-backup.html',
    'ca-cloud': '/imported-ca-cloud.html',
    'cloud-object-storage': '/imported-cloud-object-storage.html',
    'microsoft-agent-365': '/imported-microsoft-agent-365.html',
    'register-a-domain-name': '/imported-register-a-domain-name.html',
    'media-kit': '/imported-media-kit.html',
    'faceoff-privacy-in-a-box': '/imported-faceoff-privacy-in-a-box.html',
    'faceoff-security-in-a-box': '/imported-faceoff-security-in-a-box.html',
    'career-handbook': '/imported-career-handbook.html',
    'secure-file-transfer': '/imported-secure-file-transfer.html',
    'eccouncil-services': '/imported-eccouncil-services.html',
    'podcast-catalog': '/imported-podcast-catalog.html',
    'nigeria-ndpa': '/imported-nigeria-data-protection-act-ndpa.html',
    'digicert-catalogue': '/imported-digicert-catalogue.html',
    'microsoft-services': '/imported-microsoft-services.html',
    'digicert-services': '/imported-digicert-services.html',
    'geotrust-services': '/imported-geotrust-services.html',
    'sectigo-services': '/imported-sectigo-services.html',
    'kaspersky-services': '/imported-kaspersky-services.html',
    'sentinelone-services': '/imported-sentinelone-services.html',
    'opentext-services': '/imported-opentext-services.html',
    'cybird-services': '/imported-cybird-services.html',
    'fortinet-services': '/imported-fortinet-services.html',
    'hpe-services': '/imported-hpe-services.html',
    'all-paloalto-products': '/imported-all-paloalto-products.html',
    'vietnam-go-to-market-strategy': '/imported-vietnam-go-to-market-strategy.html',
    'poland-go-to-market-strategy': '/imported-poland-go-to-market-strategy.html',
    'europe-go-to-market-strategy': '/imported-europe-go-to-market-strategy.html',
    'uk-go-to-market-strategy': '/imported-uk-go-to-market-strategy.html',
    'saudi-arabia-go-to-market-strategy': '/imported-saudi-arabia-go-to-market-strategy.html',
    'rwanda-go-to-market-strategy': '/imported-rwanda-go-to-market-strategy.html',
    'new-zealand-go-to-market-strategy': '/imported-new-zealand-go-to-market-strategy.html',
    'canada-go-to-market-strategy': '/imported-canada-go-to-market-strategy.html',
    'tanzania-go-to-market-strategy': '/imported-tanzania-go-to-market-strategy.html',
    'singapore-go-to-market-strategy': '/imported-singapore-go-to-market-strategy.html',
    'malaysia-go-to-market-strategy': '/imported-malaysia-go-to-market-strategy.html',
    'australia-go-to-market-strategy': '/imported-australia-go-to-market-strategy.html',
    'uae-go-to-market-strategy': '/imported-uae-go-to-market-strategy.html',
    'south-africa-go-to-market-strategy': '/imported-south-africa-go-to-market-strategy.html',
    'india-go-to-market-strategy': '/imported-india-go-to-market-strategy.html',
    'germany-go-to-market-strategy': '/imported-germany-go-to-market-strategy.html',
    'usa-go-to-market-strategy': '/imported-usa-go-to-market-strategy.html',
    'nigeria-go-to-market-strategy': '/imported-nigeria-go-to-market-strategy.html',
    'hungary-go-to-market-strategy': '/imported-hungary-go-to-market-strategy.html',
    'indonesia-go-to-market-strategy': '/imported-indonesia-go-to-market-strategy.html',
    'nvidia-rtx-pro-4500-blackwell': '/imported-nvidia-rtx-pro-4500-blackwell.html',
    'cambodia-go-to-market-strategy': '/imported-cambodia-go-to-market-strategy.html',
    'mauritius-go-to-market-strategy': '/imported-mauritius-go-to-market-strategy.html',
    'ethiopia-go-to-market-strategy': '/imported-ethiopia-go-to-market-strategy.html',
    'sweden-go-to-market-strategy': '/imported-sweden-go-to-market-strategy.html',
    'finland-go-to-market-strategy': '/imported-finland-go-to-market-strategy.html',
    'ssl-tools': '/imported-ssl-tools.html',
    'endpoint-security': '/imported-endpoint-security.html',
    'web-application-firewall': '/imported-web-application-firewall.html',
    'directconnect': '/imported-directconnect.html',
    'cloudconnect': '/imported-cloudconnect.html',
    'public-ip': '/imported-public-ip.html',
    'bandwidth': '/imported-bandwidth.html',
    'network-security': '/imported-network-security.html',
    'akamai-cloud': '/imported-akamai-cloud.html',
    'smime-certificates': '/imported-smime-certificates.html',
    'ip-address-mgmt-ipam': '/imported-ip-address-mgmt-ipam.html',
    'data-security-posture-mgmt': '/imported-data-security-posture-mgmt.html',
    'commvault-overview': '/imported-commvault-overview.html',
    'smb-digital-transformation': '/imported-smb-digital-transformation.html',
    'b2b-data-enrichment': '/imported-b2b-data-enrichment.html',
    'naam-ai-caller-id': '/imported-naam-ai-caller-id.html',
    'website-design-packages': '/imported-website-design-packages.html',
    'spain-go-to-market-strategy': '/imported-spain-go-to-market-strategy.html',
    'senegal-go-to-market-strategy': '/imported-senegal-go-to-market-strategy.html',
    'angola-go-to-market-strategy': '/imported-angola-go-to-market-strategy.html',
    'fiji-go-to-market-strategy': '/imported-fiji-go-to-market-strategy.html',
    'trinidad-and-tobago-go-to-market-strategy': '/imported-trinidad-and-tobago-go-to-market-strategy.html',
    'russia-go-to-market-strategy': '/imported-russia-go-to-market-strategy.html',
    'france-go-to-market-strategy': '/imported-france-go-to-market-strategy.html',
    'japan-go-to-market-strategy': '/imported-japan-go-to-market-strategy.html',
    'ghana-go-to-market-strategy': '/imported-ghana-go-to-market-strategy.html',
    'kenya-go-to-market-strategy': '/imported-kenya-go-to-market-strategy.html',
    'veeam-services': '/imported-veeam-services.html',
    'dell-services': '/imported-dell-services.html',
    'oracle-cloud-services': '/imported-oracle-cloud-services.html',
    'ibm-multicloud-services': '/imported-ibm-multicloud-services.html',
    'smart-manufacturing': '/imported-smart-manufacturing.html',
    'dpo-genie365-services': '/imported-dpo-genie365-services.html',
    'ai-training-integrated-program': '/imported-ai-training-integrated-program.html',
    'ai-training-chartered-accountants': '/imported-ai-training-chartered-accountants.html',
    'ai-training-bankers': '/imported-ai-training-bankers.html',
    'ai-training-government-psu': '/imported-ai-training-government-psu.html',
    'ai-training-medical-doctors': '/imported-ai-training-medical-doctors.html',
    'ai-training-insurance-professionals': '/imported-ai-training-insurance-professionals.html',
    'multi-factor-authentication': '/imported-multi-factor-authentication.html',
    'identity-and-access-management': '/imported-identity-and-access-management.html',
    'privileged-access-management': '/imported-privileged-access-management.html',
    'privileged-identity-management': '/imported-privileged-identity-management.html',
    'identity-governance-and-administration': '/imported-identity-governance-and-administration.html',
    'iam-assessment': '/imported-iam-assessment.html',
    'active-directory-assessment': '/imported-active-directory-assessment.html',
    'security-hardware-token': '/imported-security-hardware-token.html',
    'digital-authenticity-verification': '/imported-digital-authenticity-verification.html',
    'devsecops': '/imported-devsecops.html',
    'cloudops': '/imported-cloudops.html',
    'dataops': '/imported-dataops.html',
    'acronis-cyber-intelligence': '/imported-acronis-cyber-intelligence.html',
    'acronis-cyber-frame': '/imported-acronis-cyber-frame.html',
    'acronis-workflow-automation': '/imported-acronis-workflow-automation.html',
    'resilience-operations': '/imported-resilience-operations.html',
    'cloud-operations': '/imported-cloud-operations.html',
    'database-operations': '/imported-database-operations.html',
    'network-operations': '/imported-network-operations.html',
    'security-operations': '/imported-security-operations.html',
    'workspace-operations': '/imported-workspace-operations.html',
    'digicert-content-trust-manager': '/imported-digicert-content-trust-manager.html',
    'digicert-ai-trust-manager': '/imported-digicert-ai-trust-manager.html',
    'digicert-dns': '/imported-digicert-dns.html',
    'digicert-quantum-central': '/imported-digicert-quantum-central.html',
    'post-quantum-certificates': '/imported-post-quantum-certificates.html',
    'x9-certificate': '/imported-x9-certificate.html',
    'brand-monitoring-and-takedown': '/imported-brand-monitoring-takedown.html',
    'attack-surface-monitoring': '/imported-attack-surface.html',
    'ai-soc': '/imported-ai-soc.html',
    'hybrid-cloud-service': '/imported-hybrid-cloud-service.html',
    'edge-cloud': '/imported-edge-cloud.html',
    'edge-cloud-platform': '/imported-edge-cloud-platform.html',
    'github-services': '/imported-github-services.html',
    'national-industrial-corridor-development-programme': '/imported-national-industrial-corridor-development-programme.html',
    'gitlab-services': '/imported-gitlab-services.html',
    'ot-assessment': '/imported-ot-assessment.html',
    'blue-team-assessment': '/imported-blue-team-assessment.html',
    'red-team-assessment': '/imported-red-team-assessment.html',
    'cloud-security-assessment': '/imported-cloud-security-assessment.html',
    'acronis-ai-solution': '/imported-acronis-ai-solution.html',
    'smb-cloud-desktop': '/imported-smb-cloud-desktop.html',
    'ai-factory': '/imported-ai-factory.html',
    'acronis-cyberfit-score': '/imported-acronis-cyberfit-score.html',
    'acronis-ransomware-warranty': '/imported-acronis-ransomware-warranty.html',
    'azure-services': '/imported-azure-services.html',
    'aws-services': '/imported-aws-services.html',
    'certificate-lifecycle-management-platforms': '/imported-certificate-lifecycle-management-platforms.html',
    'autoinstall-ssl-for-web-hosts': '/imported-autoinstall-ssl-for-web-hosts.html',
    'autoinstall-ssl-for-linux-and-windows': '/imported-autoinstall-ssl-for-linux-and-windows.html',
    'waap-as-a-service': '/imported-waap-as-a-service.html',
    'threat-intelligence': '/imported-threat-intelligence.html',
    'cyber-security-audit': '/imported-cyber-security-audit.html',
    'third-party-risk-management': '/imported-third-party-risk-management.html',
    'managed-bug-bounty': '/imported-managed-bug-bounty.html',
    'digital-risk-monitoring': '/imported-digital-risk-monitoring.html',
    'iot-cloud': '/imported-iot-cloud.html',
    'cdn-cloud': '/imported-cdn-cloud.html',
    'email-security-enterprise': '/imported-email-security-enterprise.html',
    'red-hat': '/imported-red-hat.html',
    'openshift-as-a-service': '/imported-openshift-as-a-service.html',
    'all-cloudflare-products': '/imported-all-cloudflare-products.html',
    'qualys-services': '/imported-qualys-services.html',
    'patch-mgmt-as-a-service': '/imported-patch-mgmt-as-a-service.html',
    'sitelock': '/imported-sitelock.html',
    'ssl-installation-service': '/imported-ssl-installation-service.html',
    'acronis-ot': '/imported-acronis-ot.html',
    'whats-new': '/imported-whats-new.html',
    'fortinet-fortigate': '/imported-fortinet-fortigate.html',
    'sql-server-comparison': '/imported-sql-server-editions-comparison.html',
    'windows-server-comparison': '/imported-windows-server-2025-editions-comparison.html',
    'teamviewer': '/imported-teamviewer.html',
    'anydesk': '/imported-anydesk.html',
    'sap-s4-hana-private-cloud': '/imported-sap-s4-hana-private-cloud.html',
    'sap-b1-cloud': '/imported-sap-b1-cloud.html',
    'sap-hosting': '/imported-sap-hosting.html',
    'cloud-desktop-enterprise-vdi': '/imported-cloud-desktop-enterprise-vdi.html',
    'accops-digital-workspace': '/imported-accops-digital-workspace.html',
    'co-location-services': '/imported-co-location-services.html',
    'hybrid-cloud': '/imported-hybrid-cloud.html',
    'global-cloud': '/imported-global-cloud.html',
    'accops-hyworks': '/imported-accops-hyworks.html',
    'accops-hysecure': '/imported-accops-hysecure.html',
    'accops-hyid': '/imported-accops-hyid.html',
    'accops-hylabs': '/imported-accops-hylabs.html',
    'accops-hydesk': '/imported-accops-hydesk.html',
    'more-from-accops': '/imported-more-from-accops.html',
    'cpanel-control-panel': '/imported-cpanel-control-panel.html',
    'power-pages': '/imported-power-pages.html',
    'managed-gws': '/imported-managed-gws.html',
    'ai-identity-security': '/imported-ai-identity-security.html',
    'ai-security-platform': '/imported-ai-security-platform.html',
    'ai-security-audit': '/imported-ai-security-audit.html',
    'ai-security-assessment': '/imported-ai-security-assessment.html',
    'ai-red-teaming-services': '/imported-ai-red-teaming-services.html',
    'managed-mdm': '/imported-managed-mdm.html',
    'managed-intune-services': '/imported-managed-intune-services.html',
    'managed-phishing-simulation': '/imported-managed-phishing-simulation.html',
    'power-apps': '/imported-power-apps.html',
    'power-automate': '/imported-power-automate.html',
    'power-bi': '/imported-power-bi.html',
    'plesk-control-panel': '/imported-plesk-control-panel.html',
    'webuzo-control-panel': '/imported-webuzo-control-panel.html',
    'cloudlinux': '/imported-cloudlinux.html',
    'plesk-servers': '/imported-plesk-servers.html',
    'cpanel-servers': '/imported-cpanel-servers.html',
    'managed-microsoft-sentinel': '/imported-managed-microsoft-sentinel.html',
    'sage-300-hosting': '/imported-sage-300-hosting.html',
    'sage-x3-hosting': '/imported-sage-x3-hosting.html',
    'virtual-networks': '/imported-virtual-networks.html',
    'virtual-firewalls': '/imported-virtual-firewalls.html',
    'virtual-load-balancer': '/imported-virtual-load-balancer.html',
    'gcc-cloud': '/imported-gcc-cloud.html',
    'sap-on-azure': '/imported-sap-on-azure.html',
    'sap-on-gcp': '/imported-sap-on-gcp.html',
    'sap-on-aws': '/imported-sap-on-aws.html',
    'scrutiny-dlp': '/imported-scrutiny-dlp.html',
    'scrutiny-edr': '/imported-scrutiny-edr.html',
    cybird: 'about:blank',

    'cybird-sections': '/imported-cybird-sections.html',

    veritas: 'about:blank',

    'managed-pki': '/imported-managed-pki.html',
    'managed-pki-hero': '/imported-managed-pki-hero.html',
    'private-ca': '/imported-private-ca.html',
    'private-ca-hero': '/imported-private-ca-hero.html',
    'iot-pki': '/imported-iot-pki.html',
    'iot-pki-hero': '/imported-iot-pki-hero.html',
    'iot-device-certificates': '/imported-iot-device-certificates.html',
    'iot-device-certificates-hero': '/imported-iot-device-certificates-hero.html',
    'cloud-code-signing': '/imported-cloud-code-signing.html',
    'cloud-code-signing-hero': '/imported-cloud-code-signing-hero.html',
    'clm-solutions': '/imported-clm-solutions.html',
    'clm-solutions-hero': '/imported-clm-solutions-hero.html',
    'matter-dac': '/imported-matter-dac.html',
    'matter-dac-hero': '/imported-matter-dac-hero.html',
    'pki-software': '/imported-pki-software.html',
    'pki-software-hero': '/imported-pki-software-hero.html',
    'windows-365': '/imported-windows-365.html',
    'windows-365-hero': '/imported-windows-365-hero.html',

    'project-server': '/imported-project-server.html',
    'microsoft-viva': '/imported-microsoft-viva.html',
    'microsoft-visio': '/imported-microsoft-visio.html',
    'genian-nac': '/imported-genian-nac.html',

    'wordpress-vps': '/imported-wordpress-vps.html',
    'wordpress-vps-hero': '/imported-wordpress-vps-hero.html',
    'general-compute': '/imported-general-compute.html',
    'general-compute-hero': '/imported-general-compute-hero.html',
    'bio-link': '/imported-bio-link.html',
    'bio-link-hero': '/imported-bio-link-hero.html',
    '47-day-ssl': '/imported-47-day-ssl.html',
    '47-day-ssl-hero': '/imported-47-day-ssl-hero.html',
    'direct-backup': '/imported-acronis-direct-backup.html',
    'direct-backup-hero': '/imported-acronis-direct-backup-hero.html',
    druva: '/imported-druva.html',
    'druva-hero': '/imported-druva-hero.html',
    cpanel: '/imported-cpanel-vps.html',
    'cpanel-hero': '/imported-cpanel-vps-hero.html',
    'acronis-ai': '/imported-acronis-ai.html',
    'acronis-ai-hero': '/imported-acronis-ai-hero.html',
    openclaw: '/imported-openclaw-vps.html',
    'openclaw-hero': '/imported-openclaw-vps-hero.html',
    kubernetes: '/imported-kubernetes.html',
    podcasts: '/imported-podcasts.html',
    deepcall: '/imported-deepcall.html',
    workspace: '/imported-sarv-workspace.html',
    rapidssl: '/imported-rapidssl.html',
    sectigo: '/imported-sectigo-code-signing.html',
    'sectigo-catalogue': '/imported-sectigo-ssl-certificates.html',
    'sectigo-ev': '/imported-sectigo-ev-code-signing.html',
    mark: '/imported-mark-certificates.html',
    'website-security': '/imported-website-security.html',
    'certificate-management': '/imported-certificate-management.html',
    'code-signing-certificates': '/imported-code-signing-certificates.html',
    'email-signing-certificates': '/imported-email-signing-certificates.html',
    'digicert-standard-ssl': '/imported-digicert-standard-ssl.html',
    'digicert-ev-ssl': '/imported-digicert-ev-ssl.html',
    'digicert-multi-domain-ssl': '/imported-digicert-multi-domain-ssl.html',
  };
  private readonly sourceTitles: Record<InteractiveContentSource, string> = {

    'ai-workers': 'AI Workers Workspace, agent catalogue, workspace configurator, ROI calculator and readiness quiz',
    'digital-twin': 'Digital Twin as a Service, live models, simulations and deployment options',
    'cloud-native-security-platform': 'Cloud Native Security Platform, cloud posture, workload protection, identity and application security',
    'azure-ai-foundry-copilot-studio': 'Azure AI Foundry and Copilot Studio, enterprise agents, RAG, governance and credit estimator',
    'microsoft-365-governance': 'Microsoft 365 governance architecture, maturity check, RACI template and licence coverage checker',
    'dpdp-compliance-platform': 'DPDP Compliance Platform, consent, privacy rights and compliance workflows',

    'urban-cooperative-banks-go-to-market-strategy': 'Urban Co-operative Banks Go-to-Market Strategy',
    'cyber-insurance-for-businesses': 'Cyber Insurance for Businesses',
    'cyber-insurance-for-individuals': 'Cyber Insurance for Individuals',
    'cyber-insurance-for-executives': 'Cyber Insurance for Executives',
    'enterprise-dpdp-platform': 'DPDPA for Enterprise',
    'cloud-disaster-recovery-smb-faq': 'Cloud DR for SMBs, answered',
    'cloud-disaster-recovery-smb-opening': 'Cloud Disaster Recovery for SMB',

    'ai-training-live-online': 'Live Online AI Training',
    'ai-training-educators': 'AI Training for Educators',
    'ai-adoption-framework': 'AI Adoption Framework',
    'asset-tokenization-platform': 'Asset Tokenization Platform',
    'fractional-chief-ai-officer': 'Fractional Chief AI Officer',

    'microsoft-defender': 'Microsoft Defender: Products, Coverage, Pricing, Security And FAQs',
    'mobile-app-security': 'Mobile App Security: Runtime Protection, SDK Integration, Risk Assessment And FAQs',
    'data-center-build-services': 'Data Center Build Services',
    'vcio-as-a-service': 'vCIO as a Service',
    'vcto-as-a-service': 'vCTO as a Service',
    'ai-app-builder': 'AI Apps Builder: building blocks, plans, template matcher and token-cost estimator',
    'ai-ide-lab': 'AI IDE Lab: environments, classroom tools, lab configurator, sizing estimator and stack picker',
    'ai-training-for-lawyer': 'AI Training for Lawyers: curriculum, practical labs, skills assessment and enrolment',
    'dedicated-servers-usa': 'Dedicated Servers in the USA: locations, plans, configuration and hosting responsibilities',
    'dedicated-servers-europe': 'Dedicated Servers in Europe: locations, plans, configuration and EU data residency',
    'dedicated-servers-india': 'Dedicated Servers in India: cities, plans, configuration and data residency',
    'bare-metal-servers': 'Dedicated Servers: plans, configurator, server finder, cost comparison and locations',
    'acronis-cyber-platform': 'Acronis Cyber Platform: services, plans, configurator, consolidation estimator and edition finder',
    'blockchain-as-a-service': 'Blockchain as a Service: ledgers, network configuration, sizing and network finder',
    'ai-as-a-service': 'AI as a Service: stack map, configurator, service finder and usage estimator',
    'aiops-as-a-service': 'AIOps as a Service: operations workflow, plans, configurator, savings estimator and maturity quiz',
    'hardware-security-module': 'Hardware Security Module: features, deployments, configurator, sizing estimator and HSM finder',
    'cloud-hardware-security-module': 'Cloud HSM: features, deployment models, configurator, three-year TCO and key-control finder',
    'cyber-range-as-a-service': 'Cyber Range: exercise catalogue, ATT&CK coverage, programme configurator, sizing estimator and readiness quiz',
    'amd-mi300': 'AMD Instinct MI300X GPU rental',
    'ai-vector-database': 'AI Vector Database: features, configurator, memory sizing and engine picker',
    'applied-blockchain-security': 'Applied Blockchain Security: service pillars, audit scope estimator, engagement configurator and readiness quiz',
    'enterprise-rag-as-a-service': 'Enterprise RAG: deployment options, enterprise controls, configurator, sizing estimator and deployment finder',
    'bfsi-cloud': 'BFSI Cloud: regulatory mapping, architecture, due diligence, configurator, readiness checker and DR estimator',
    'industrial-park-digital-transformation': 'Industrial Park Digital Transformation: architecture, plans, configurator, maturity assessment and sizing',
    'microsoft-365-security-assessment': 'Microsoft 365 Security Assessment: workloads, packages, readiness quiz and scope estimator',
    'google-security-assessment': 'Google Security Assessment: workloads, packages, readiness quiz and scope estimator',
    'email-encryption': 'Email Encryption: encryption methods, plans, configurator, method picker and licensing',
    'enterprise-dmarc': 'Enterprise DMARC: pricing, configurator, DNS-record builder and enforcement journey planner',
    'email-security-smb': 'Email Security SMB: plans, mailbox configurator, phishing-risk quiz and cost calculator',
    'media-and-entertainment': 'Media & Entertainment Cloud: media workflows, plans, readiness assessment and render-hours estimator',
    'retail-cloud': 'Retail Cloud: retail stack, plans, readiness assessment and peak-season calculator',
    'agriculture-cloud': 'Agriculture Cloud strategy briefing',
    'healthcare-cloud': 'HealthCare Cloud: healthcare stack, plans, readiness assessment and PACS storage calculator',
    'government-cloud': 'Government Cloud: government workloads, plans, readiness assessment and portal-surge calculator',
    'higher-education-cloud': 'Higher Education Cloud: academic workflows, plans, readiness assessment and exam-day calculator',
    'construction-cloud': 'Construction Cloud: construction workflows, plans, readiness assessment and site-storage calculator',
    'pharmaceutical-cloud': 'Pharmaceutical Cloud: pharmaceutical workloads, plans, readiness assessment and validation-effort calculator',
    'logistics-cloud': 'Logistics Cloud: logistics workloads, plans, readiness assessment and fleet-IoT sizing',
    'hospitality-cloud': 'Hospitality Cloud: hospitality workloads, plans, readiness assessment and guest Wi-Fi sizing',
    'manufacturing-cloud': 'Manufacturing Cloud: manufacturing workloads, plans, readiness assessment and IIoT sizing',
    'insurance-cloud': 'Insurance Cloud: insurance workloads, plans, readiness assessment and claims calculator',
    'smb-cloud': 'SMB Cloud: business bundles, plans, IT health check and cost calculator',
    'web3-blockchain-infrastructure': 'Blockchain Infrastructure: blockchain products, chains, APIs, plans, capacity estimator and node finder',
    'phishing-incident-response': 'Phishing Incident Response: response workflow, plans, configurator, time-saved estimator and readiness quiz',
    'security-awareness-lms': 'Security Awareness LMS: course library, plans, configurator, ROI estimator and learning-path builder',
    'email-signature': 'Email Signature: signature workflows, plans, configurator, signature builder and cost calculator',
    'staff-augmentation': 'Staff Augmentation: roles, skills matrix, pricing configurator, team builder and hiring comparison',
    'amd-epyc-cpu-comparison': 'AMD EPYC CPU comparison, workload finder and licensing calculator',
    'nvidia-server-gpu-comparison': 'NVIDIA server GPU comparison, workload finder and model memory calculator',
    'vciso-as-a-service': 'vCISO as a Service',
    'vcaio-as-a-service': 'vCAIO as a Service',
    'managed-identity-service': 'Managed Identity Service',
    'vcio-why': 'Why XcellHost for vCIO as a Service',
    'entra-id-backup': 'Entra ID Backup: Identity Protection, Recovery, Pricing And FAQs',
    'ca-cloud': 'CA Cloud',
    'cloud-object-storage': 'Cloud Object Storage',
    'druva-licensing-guide': 'Druva Licensing Guide',
    'veeam-licensing-guide': 'Veeam Licensing Guide',
    'acronis-licensing-guide': 'Acronis Licensing Guide',
    'microsoft-csp-licensing-guide': 'Microsoft CSP Licensing Guide',
    'microsoft-365-licensing-guide': 'Microsoft 365 Licensing Guide',
    'microsoft-agent-365': 'Microsoft Agent 365',
    'register-a-domain-name': 'Register A Domain Name',
    'media-kit': 'Media Kit',
    'faceoff-privacy-in-a-box': 'FaceOff Privacy in a Box',
    'faceoff-security-in-a-box': 'FaceOff Security in a Box',
    'career-handbook': 'Career Handbook',
    'secure-file-transfer': 'Secure File Transfer',
    'eccouncil-services': 'EC-Council Programs',
    'podcast-catalog': 'The XcellHost Podcast',
    'nigeria-ndpa': 'Nigeria Data Protection Act (NDPA)',
    'digicert-catalogue': 'DigiCert SSL Certificates',
    'microsoft-services': 'Microsoft Products and Services',
    'digicert-services': 'DigiCert Products and Services',
    'geotrust-services': 'GeoTrust Products and Services',
    'sectigo-services': 'Sectigo Products and Services',
    'kaspersky-services': 'Kaspersky Products and Services',
    'sentinelone-services': 'SentinelOne Products and Services',
    'opentext-services': 'OpenText Products and Services',
    'cybird-services': 'Cybird Products and Services',
    'fortinet-services': 'Fortinet Products and Services',
    'hpe-services': 'HPE Products and Services',
    'all-paloalto-products': 'Palo Alto Networks Products and Services',
    'vietnam-go-to-market-strategy': 'Vietnam Go-to-Market Strategy',
    'poland-go-to-market-strategy': 'Poland Go-to-Market Strategy',
    'europe-go-to-market-strategy': 'Europe Go-to-Market Strategy',
    'uk-go-to-market-strategy': 'UK Go-to-Market Strategy',
    'saudi-arabia-go-to-market-strategy': 'Saudi Arabia Go-to-Market Strategy',
    'rwanda-go-to-market-strategy': 'Rwanda Go-to-Market Strategy',
    'new-zealand-go-to-market-strategy': 'New Zealand Go-to-Market Strategy',
    'canada-go-to-market-strategy': 'Canada Go-to-Market Strategy',
    'tanzania-go-to-market-strategy': 'Tanzania Go-to-Market Strategy',
    'singapore-go-to-market-strategy': 'Singapore Go-to-Market Strategy',
    'malaysia-go-to-market-strategy': 'Malaysia Go-to-Market Strategy',
    'australia-go-to-market-strategy': 'Australia Go-to-Market Strategy',
    'uae-go-to-market-strategy': 'UAE Go-to-Market Strategy',
    'south-africa-go-to-market-strategy': 'South Africa Go-to-Market Strategy',
    'india-go-to-market-strategy': 'India Go-to-Market Strategy',
    'germany-go-to-market-strategy': 'Germany Go-to-Market Strategy',
    'usa-go-to-market-strategy': 'USA Go-to-Market Strategy',
    'nigeria-go-to-market-strategy': 'Nigeria Go-to-Market Strategy',
    'hungary-go-to-market-strategy': 'Hungary Go-to-Market Strategy',
    'indonesia-go-to-market-strategy': 'Indonesia Go-to-Market Strategy',
    'nvidia-rtx-pro-4500-blackwell': 'NVIDIA RTX PRO 4500 Blackwell',
    'cambodia-go-to-market-strategy': 'Cambodia Go-to-Market Strategy',
    'mauritius-go-to-market-strategy': 'Mauritius Go-to-Market Strategy',
    'ethiopia-go-to-market-strategy': 'Ethiopia Go-to-Market Strategy',
    'sweden-go-to-market-strategy': 'Sweden Go-to-Market Strategy',
    'finland-go-to-market-strategy': 'Finland Go-to-Market Strategy',
    'ssl-tools': 'SSL Tools',
    'endpoint-security': 'Endpoint Security',
    'web-application-firewall': 'Web Application Firewall',
    'directconnect': 'DirectConnect',
    'cloudconnect': 'CloudConnect',
    'public-ip': 'Public IP',
    'bandwidth': 'Bandwidth',
    'network-security': 'Network & Security',
    'akamai-cloud': 'Akamai Cloud',
    'smime-certificates': 'S/MIME Certificates',
    'ip-address-mgmt-ipam': 'IP Address Management (IPAM)',
    'data-security-posture-mgmt': 'Data Security Posture Management',
    'commvault-overview': 'Commvault',
    'smb-digital-transformation': 'SMB Digital Transformation',
    'b2b-data-enrichment': 'B2B Data Enrichment',
    'naam-ai-caller-id': 'Naam AI Caller ID',
    'website-design-packages': 'Website Design Packages',
    'spain-go-to-market-strategy': 'Spain Go-to-Market Strategy',
    'senegal-go-to-market-strategy': 'Senegal Go-to-Market Strategy',
    'angola-go-to-market-strategy': 'Angola Go-to-Market Strategy',
    'fiji-go-to-market-strategy': 'Fiji Go-to-Market Strategy',
    'trinidad-and-tobago-go-to-market-strategy': 'Trinidad and Tobago Go-to-Market Strategy',
    'russia-go-to-market-strategy': 'Russia Go-to-Market Strategy',
    'france-go-to-market-strategy': 'France Go-to-Market Strategy',
    'japan-go-to-market-strategy': 'Japan Go-to-Market Strategy',
    'ghana-go-to-market-strategy': 'Ghana Go-to-Market Strategy',
    'kenya-go-to-market-strategy': 'Kenya Go-to-Market Strategy',
    'veeam-services': 'Veeam Products and Services',
    'dell-services': 'Dell Products and Services',
    'oracle-cloud-services': 'Oracle Cloud Products and Services',
    'ibm-multicloud-services': 'IBM Multicloud Products and Services',
    'smart-manufacturing': 'Industry 5.0 and Smart Manufacturing',
    'dpo-genie365-services': 'DPO Genie365 Products and Services',
    'ai-training-integrated-program': 'Integrated AI Training Program',
    'ai-training-chartered-accountants': 'AI Training For Chartered Accountants',
    'ai-training-bankers': 'AI Training for Bankers',
    'ai-training-government-psu': 'AI Training for Government & PSUs',
    'ai-training-medical-doctors': 'AI Training For Medical Doctors',
    'ai-training-insurance-professionals': 'AI Training For Insurance Professionals',
    'multi-factor-authentication': 'Multi-Factor Authentication',
    'identity-and-access-management': 'Identity & Access Management',
    'privileged-access-management': 'Privileged Access Management',
    'privileged-identity-management': 'Privileged Identity Management',
    'identity-governance-and-administration': 'Identity Governance & Administration',
    'iam-assessment': 'IAM Assessment',
    'active-directory-assessment': 'Active Directory Assessment',
    'security-hardware-token': 'Security Hardware Token',
    'digital-authenticity-verification': 'Digital Authenticity Verification',
    'devsecops': 'DevSecOps: secure delivery pipelines, assessments and service configuration',
    'cloudops': 'CloudOps: cloud operations, cost and SLO tools, service configuration',
    'dataops': 'DataOps: data pipelines, contracts, observability and service configuration',
    'acronis-cyber-intelligence': 'Acronis Cyber Intelligence',
    'acronis-cyber-frame': 'Acronis Cyber Frame',
    'acronis-workflow-automation': 'Acronis Workflow Automation',
    'resilience-operations': 'Resilience Operations',
    'cloud-operations': 'Cloud Operations',
    'database-operations': 'Database Operations',
    'network-operations': 'Network Operations',
    'security-operations': 'Security Operations',
    'workspace-operations': 'Workspace Operations',


    'acronis-ai-solution': 'Acronis AI platform, animated agent operations, product orbit, capability demos, agent simulator, MSP calculator, pricing, FAQs and related services',
    'smb-cloud-desktop': 'SMB Cloud Desktop, animated desktop scenes, applications, access, security, pricing, cost calculator, plan picker and getting-started steps',
    'ai-factory': 'AI Factory, animated control room, GPU sizing, inference simulator, configurator, readiness check, FAQs and related services',
    'acronis-cyberfit-score': 'Acronis CyberFit Score, five animated score scenes, scoring estimator, priority planner, pricing, FAQs and related services',
    'acronis-ransomware-warranty': 'Acronis Anti-Ransomware Warranty, five animated recovery scenes, eligibility checker, downtime calculator, pricing, quotation form, FAQs and related services',
    'azure-services': 'Microsoft Azure services, five animated scenes, searchable catalogue, category filters, popular services, goal finder, stack builder, quotation form and partner ecosystem',
    'aws-services': 'Amazon Web Services, animated service constellation, searchable catalogue, category panels, goal finder, stack builder, quotations, partners, certifications and FAQs',
    'certificate-lifecycle-management-platforms': 'Certificate Lifecycle Management Platforms, five animated CLM scenes, discovery architecture, lifetime bars, integration and use-case tabs, managed pricing configurator, estate sizer, readiness quiz, onboarding and Why XcellHost',
    'autoinstall-ssl-for-web-hosts': 'AutoInstall SSL for Web Hosts, five animated control-panel scenes, renewal chart, architecture flow, platform tabs, fleet planner, pricing configurator, reseller margin calculator, trial terminal and Why XcellHost',
    'autoinstall-ssl-for-linux-and-windows': 'AutoInstall SSL for Linux and Windows, five animated server-agent scenes, architecture flow, renewal countdown, per-server pricing configurator, renewal effort calculator, compatibility checker, setup and Why XcellHost',
    'waap-as-a-service': 'WAAP as a Service, five animated protection scenes, coverage orbit, engine tabs, managed dashboard, pricing configurator, readiness quiz, traffic sizer, onboarding and Why XcellHost',


    'digicert-content-trust-manager': 'DigiCert Content Trust Manager, content provenance, signing, sizing and FAQs',
    'digicert-ai-trust-manager': 'DigiCert AI Trust Manager, agent identities, integrity, sizing and FAQs',
    'digicert-dns': 'DigiCert DNS, authoritative DNS, failover, health checks, sizing and FAQs',
    'digicert-quantum-central': 'DigiCert Quantum Central, cryptographic inventory, migration planning, sizing and FAQs',
    'post-quantum-certificates': 'Post Quantum Certificates, migration planning, certificate size lab and FAQs',
    'x9-certificate': 'X9 Certificate, mutual TLS, DTCC readiness checker and FAQs',
    'brand-monitoring-and-takedown': 'Brand Monitoring & Takedown, brand risk checker and FAQs',
    'attack-surface-monitoring': 'Attack Surface Monitoring, sample asset map, remediation priorities and FAQs',
    'ai-soc': 'AI SOC, sample alert triage, incident replay, response playbooks and FAQs',

    'threat-intelligence': 'Threat Intelligence, five animated intelligence scenes, intelligence levels, methodology, pricing configurator, intel needs quiz, feed sizing and Getting started timeline',
    'cyber-security-audit': 'Cyber Security Audit, animated audit evidence, control mapping, findings and remediation, scope filter, sampling, pricing, quotation form, estimator, readiness checker and seven engagement steps',
    'third-party-risk-management': 'Third Party Risk Management, animated vendor network, tiering, questionnaire, monitoring and scorecard scenes, tier calculator, questionnaire picker, module download, pricing and programme onboarding',
    'managed-bug-bounty': 'Managed Bug Bounty, animated researcher programme, report triage, retest, rewards and programme metrics, programme models, reward planner, downloadable scope builder, pricing and Why XcellHost',
    'ot-assessment': 'OT Assessment, animated passive discovery, zones and conduits, legacy assets, IT/OT boundary and risk roadmap, Purdue explorer, site scoper, pricing, IEC 62443 zone checklist and engagement steps',
    'blue-team-assessment': 'Blue Team Assessment, animated SOC maturity, triage, log visibility, playbook and incident timeline scenes, scope explorer, deliverables, industry tabs, pricing, maturity self-assessment, tabletop planner and engagement steps',
    'red-team-assessment': 'Red Team Assessment, animated objective map, red versus blue timeline, threat-led scenarios, white team control, findings replay, readiness checker, engagement scoper, pricing and engagement steps',
    'cloud-security-assessment': 'Cloud Security Assessment, animated multi-cloud posture, identity, exposure, remediation and compliance scenes, shared responsibility, scope radar, pricing, estimator and CIS readiness quiz',
    'digital-risk-monitoring': 'Digital Risk Monitoring, animated lookalike domains, leaked credentials, fake profile takedowns, dark-web mentions and exposure score, scope explorer, quick-check, plan picker and configurator',
    'office-365-e1-nonprofit': 'Office 365 E1 Nonprofit, animated verification, web apps, email, Teams and field data scenes, savings calculator, fit checker, pricing, quote form, FAQs and nonprofit plans',
    'teams-essentials-frontline': 'Teams Essentials for Frontline, animated crew scenes, pricing, plan chooser, crew cost calculator, quote form, FAQs and related plans',
    'office-365-e5': 'Office 365 E5, animated mail protection, compliance, reporting and voice scenes, pricing, upgrade calculator, plan chooser, quote form, FAQs and related plans',
    'microsoft-365-f1': 'Microsoft 365 F1, animated Shifts, Walkie Talkie, Tasks, shared device and Office scenes, licence mix planner, plan chooser, pricing, FAQs and related plans',
    'microsoft-365-e5': 'Microsoft 365 E5, animated phishing protection, identity, ransomware, compliance and reporting scenes, pricing, consolidation, regulator mapper, FAQs and related plans',
    'microsoft-365-e3': 'Microsoft 365 E3, animated apps, Exchange, Teams, Intune and security scenes, licence mix planner, pricing and FAQs',
    'office-365-e1': 'Office 365 E1',
    'office-365-e3': 'Office 365 E3',
    'office-365-f3': 'Office 365 F3',
    'microsoft-365-f3': 'Microsoft 365 F3',
    'office-365-e3-nonprofit': 'Office 365 E3 Nonprofit',
    'microsoft-365-business-premium-nonprofit': 'Microsoft 365 Business Premium Nonprofit',
    'microsoft-365-e3-nonprofit': 'Microsoft 365 E3 Nonprofit',
    'microsoft-365-f3-nonprofit': 'Microsoft 365 F3 Nonprofit',
    'microsoft-365-e5-nonprofit': 'Microsoft 365 E5 Nonprofit',
    'purple-team-assessment': 'Purple Team Assessment, collaborative detection exercises, scenarios, readiness quiz, pricing and FAQs',
    'breach-and-attack-simulation': 'Breach and Attack Simulation, continuous control validation, self-check, programme planner, pricing and FAQs',
    'hybrid-cloud-service': 'Hybrid Cloud, animated connectivity, cloud bursting, placement, recovery and operations scenes, pricing, placement advisor, link sizer and Why XcellHost',
    'edge-cloud': 'Edge Cloud, animated fleet, offline operation, edge AI, deployment and security scenes, node pricing, latency map, backhaul savings and onboarding',
    'edge-cloud-platform': 'Edge Cloud Platform: workload animations, edge zones, hourly pricing and console preview',
    'github-services': 'GitHub Services: Enterprise, Copilot, Actions, sizing and service configuration',
    'national-industrial-corridor-development-programme': 'National Industrial Corridor Development Programme: corridor explorer, factory IT builder and smart-city readiness',
    'gitlab-services': 'GitLab Services: hosting, licences, sizing and service configuration',
    'iot-cloud': 'IoT Cloud, animated telemetry, device identity, edge buffering, alert and OTA scenes, fleet simulator, device pricing, protocol picker and Why XcellHost',
    'cdn-cloud': 'CDN Cloud, animated cache hits, origin shield, purge, security and media scenes, plans, cache simulator, traffic estimator and migration',
    'email-security-enterprise': 'Email Security Enterprise, animated mail estate, high availability, DLP, DMARC and archive scenes, estate sizing and change-managed rollout',
    'red-hat': 'Red Hat services, animated RHEL, Ansible, OpenShift, virtualisation and AI scenes, service explorer and Stack Builder',
    'openshift-as-a-service': 'OpenShift as a Service, managed clusters, virtualization, pricing configurator, workload sizing and platform finder',
    'all-cloudflare-products': 'All Cloudflare Products, searchable catalogue, product filters, recommendations and stack builder',
    'qualys-services': 'All Qualys Products, searchable catalogue, product filters, recommendations and stack builder',
    'patch-mgmt-as-a-service': 'Patch Management as a Service, patch operations, pricing configurator, risk calculator and SLA finder',
    'cloud-disaster-recovery-smb': 'Cloud Disaster Recovery for SMBs, failover animations, recovery tiers, pricing, downtime calculator and recovery picker',
    'sitelock': 'SiteLock Website Security, animated scan, WAF, CDN, patching and trust seal scenes, plans and Why XcellHost',
    'ssl-installation-service': 'SSL Installation Service, animated installation desk, platforms, pricing, installation configurator and related certificates',
    'acronis-ot': 'Acronis Cyber Protect for OT, animated demo, coverage, plant sizing, recovery calculator and quotation',
    'whats-new': 'What’s New at XcellHost, animated release radar, launch spotlights and filterable release log',
    'fortinet-fortigate': 'Fortinet FortiGate, animated demo, Security Fabric, models, sizing, configuration and FAQs',
    'sql-server-comparison': 'Microsoft SQL Server editions comparison, sizing wizard, limit checker, licensing and pricing',
    'windows-server-comparison': 'Microsoft Windows Server 2025 editions comparison, edition wizard, licensing calculator, pricing and migration guidance',
    'teamviewer': 'TeamViewer remote access, animated demo, plans, pricing, selection tools and FAQs',
    'anydesk': 'AnyDesk remote access, animated demo, editions, pricing, selection tools and FAQs',
    'sap-s4-hana-private-cloud': 'SAP S/4HANA Private Cloud, animated demo, getting started, configurator, HANA sizing and FAQs',
    'sap-b1-cloud': 'SAP B1 HANA on Cloud, animated demo, getting started, plans, calculators and FAQs',
    'sap-hosting': 'SAP Hosting, animated demo, hosting process, plans, landscape sizer and FAQs',
    'cloud-desktop-enterprise-vdi': 'Cloud Desktop Enterprise VDI, animated demo, use cases, rollout timeline, pricing and FAQs',
    'accops-digital-workspace': 'Accops Digital Workspace, animated demo, use cases, pricing, support and FAQs',
    'co-location-services': 'Co-Location Services, rack space, pricing, tools and FAQs',
    'hybrid-cloud': 'Private Cloud, dedicated clusters, pricing, tools and FAQs',
    'global-cloud': 'Global Cloud, locations, pricing, tools and FAQs',
    'accops-hyworks': 'Accops HyWorks, features, tools, pricing and FAQs',
    'accops-hysecure': 'Accops HySecure, features, tools, pricing and FAQs',
    'accops-hyid': 'Accops HyID, features, tools, pricing and FAQs',
    'accops-hylabs': 'Accops HyLabs, features, tools, pricing and FAQs',
    'accops-hydesk': 'Accops HyDesk, features, tools, pricing and FAQs',
    'more-from-accops': 'More From Accops, features, tools, pricing and FAQs',
    'cpanel-control-panel': 'cPanel Control Panel licensing, tools, pricing and FAQs',
    'power-pages': 'Microsoft Power Pages portals, plans, tools and FAQs',
    'managed-gws': 'Managed Google Workspace services, tools, pricing and FAQs',
    'ai-identity-security': 'AI Identity Security services, tools, pricing and FAQs',
    'ai-security-platform': 'AI Security Platform capabilities, tools, pricing and FAQs',
    'ai-security-audit': 'AI Security Audit scope, readiness tools, pricing and FAQs',
    'ai-security-assessment': 'AI Security Assessment scope, tools, pricing and FAQs',
    'ai-red-teaming-services': 'AI Red Teaming scope, coverage tools, pricing and FAQs',
    'managed-mdm': 'Managed MDM services, tools, pricing and FAQs',
    'managed-intune-services': 'Managed Intune services, tools, pricing and FAQs',
    'managed-phishing-simulation': 'Managed phishing simulation services, awareness tools, pricing and FAQs',
    'power-apps': 'Microsoft Power Apps applications, plans, tools and FAQs',
    'power-automate': 'Microsoft Power Automate workflows, plans, tools and FAQs',
    'power-bi': 'Microsoft Power BI dashboards, plans, tools and FAQs',
    'plesk-control-panel': 'Plesk Control Panel licensing, tools, pricing and FAQs',
    'webuzo-control-panel': 'Webuzo Control Panel licensing, tools, pricing and FAQs',
    'cloudlinux': 'CloudLinux OS licensing, resource isolation, pricing and FAQs',
    'plesk-servers': 'Managed Plesk Servers, sizing, pricing and FAQs',
    'cpanel-servers': 'Managed cPanel Servers, sizing, pricing and FAQs',
    'managed-microsoft-sentinel': 'Managed Microsoft Sentinel SOC, pricing, interactive tools and FAQs',
    'sage-300-hosting': 'Sage 300 ERP Hosting, plans, add-ons, configurator and FAQs',
    'sage-x3-hosting': 'Sage X3 Hosting, plans, add-ons, configurator and FAQs',
    'virtual-networks': 'Virtual Networks, VPC plans, subnet designer and FAQs',
    'virtual-firewalls': 'Virtual Firewalls, plans, rule tester and FAQs',
    'virtual-load-balancer': 'Virtual Load Balancer, plans, traffic simulator and FAQs',
    'gcc-cloud': 'GCC Cloud services, lifecycle, planner and FAQs',
    'developer-page': 'XcellCloud developer tools, API examples and documentation',
    'sap-on-azure': 'SAP on Azure services, pricing, sizing tools and FAQs',
    'sap-on-gcp': 'SAP on Google Cloud services, pricing, sizing tools and FAQs',
    'sap-on-aws': 'SAP on AWS services, pricing, sizing tools and FAQs',
    'scrutiny-dlp': 'Scrutiny DLP plans, classifier, policy tools and FAQs',
    'scrutiny-edr': 'Scrutiny EDR plans, threat simulator, trial enquiry and FAQs',
    cybird: 'Cybird X2 security platform, animated network, plans and threat simulator',

    'cybird-sections': 'Cybird features, benefits, operation, hardware, threat simulator, comparisons, use cases, partners and pricing',

    veritas: 'AI visibility and SEO platform, interactive tools and pricing',


    'managed-pki': 'Managed PKI overview, comparisons, use-case builder and pricing',
    'managed-pki-hero': 'Managed PKI root ceremony, issuance, revocation and renewal animation',
    'private-ca': 'Private CA overview, certificate designer, comparisons, setup and pricing',
    'private-ca-hero': 'Private CA root ceremony, certificate issuance and trust animation',
    'iot-pki': 'IoT PKI provisioning, threat mapper, fleet sizing and pricing',
    'iot-pki-hero': 'IoT PKI factory provisioning and device identity animation',
    'iot-device-certificates': 'IoT Device Certificates lifecycle, certificate picker, comparisons and pricing',
    'iot-device-certificates-hero': 'IoT Device Certificates fleet identity map animation',
    'cloud-code-signing': 'Cloud Code Signing policies, CI integrations, product comparison and pricing',
    'cloud-code-signing-hero': 'Cloud Code Signing build pipeline, policy gate and HSM animation',
    'clm-solutions': 'CLM Solutions platform comparison, workload calculator, chooser and pricing',
    'clm-solutions-hero': 'Certificate lifecycle discovery, inventory and renewal animation',
    'matter-dac': 'Matter DAC trust chain, commissioning simulator, manufacturing planner and pricing',
    'matter-dac-hero': 'Matter device commissioning and attestation animation',
    'pki-software': 'PKI Software platform comparison, chooser, architecture builder and pricing',
    'pki-software-hero': 'PKI Software infrastructure deployment and operation animation',
    'windows-365': 'Windows 365 Cloud PC plans, finder, configurator, apps and cost calculators',
    'windows-365-hero': 'Windows 365 Cloud PC desktop, Entra ID, Intune and device continuity animation',

    'inference-page': 'Inference Cloud models, features and deployment options',
    'sectigo-detail': 'Sectigo certificate features, validation and pricing',
    'sectigo-catalogue': 'Sectigo SSL Certificates catalogue, validation and pricing',
    'sectigo-supplied': 'Sectigo product features, pricing and support',

    'vps-page': 'VPS hosting features, plans and server configurator',
    'project-server': 'Microsoft Project Server features, migration and pricing',
    'microsoft-viva': 'Microsoft Viva modules, employee experience and pricing',
    'microsoft-visio': 'Microsoft Visio diagrams, plans and pricing',
    'genian-nac': 'Genian NAC network access control, demos and pricing',

    'wordpress-vps': 'WordPress VPS plans, server builder and Why XcellHost',
    'wordpress-vps-hero': 'WordPress VPS animated hero and speed preview',
    'general-compute': 'General Compute plans, add-ons and launch steps',
    'general-compute-hero': 'General Compute interactive deploy preview',
    'bio-link': 'Bio Link and Digital Visiting Card tools and pricing',
    'bio-link-hero': 'XcellCard animated visiting card preview',
    '47-day-ssl': '47-Day SSL readiness, automation and pricing tools',
    '47-day-ssl-hero': '47-Day SSL certificate renewal animation',
    'direct-backup': 'Acronis Direct Cloud Backup features and interactive tools',
    'direct-backup-hero': 'Acronis direct cloud backup animation',
    druva: 'Druva Resilience Cloud features and interactive tools',
    'druva-hero': 'Druva resilience timeline animation',
    cpanel: 'cPanel VPS plans and server builder',
    'cpanel-hero': 'cPanel hosting console',
    'acronis-ai': 'Acronis AI platform, interactive demos and pricing',
    'acronis-ai-hero': 'Acronis Cyber Console animated overview',
    openclaw: 'OpenClaw VPS plans and server builder',
    'openclaw-hero': 'OpenClaw agent console',
    kubernetes: 'Managed Kubernetes workloads and calculator',
    podcasts: 'XcellHost Cloud Podcast',
    deepcall: 'Sarv DeepCall features, IVR builder and calculator',
    workspace: 'XcellWorkSpace applications and pricing',
    rapidssl: 'RapidSSL certificates, selector and calculator',
    sectigo: 'Sectigo Code Signing tools and pricing',
    'sectigo-ev': 'Sectigo EV Code Signing tools and pricing',
    mark: 'Mark Certificates eligibility, preview and pricing',
    'website-security': 'Website Security Solutions scorecard and pricing',
    'certificate-management': 'Certificate Management dashboard and calculators',
    'code-signing-certificates': 'Code Signing Certificates tools and pricing',
    'email-signing-certificates': 'Email Signing Certificates tools and pricing',
    consulting: 'Security consulting content and tools',
    'digicert-standard-ssl': 'DigiCert Standard SSL features and pricing',
    'digicert-ev-ssl': 'DigiCert EV SSL features and pricing',
    'digicert-multi-domain-ssl': 'DigiCert Multi-Domain SSL features and pricing',
    'ssl-detail': 'DigiCert certificate features and pricing',
  };


  @ViewChild('frame') frame?: ElementRef<HTMLIFrameElement>;
  private cleanup: (() => void)[] = [];

  ngOnChanges(): void {
    const source = this.source;
    if (source !== 'cybird' && source !== 'veritas') {
      this.embeddedSource = null;
      this.embeddedDocument.set(null);
      return;
    }
    if (this.embeddedSource === source) return;
    this.embeddedSource = source;
    this.embeddedDocument.set(null);
    const document = source === 'cybird'
      ? import('../data/cybird-document.data').then((module) => module.CYBIRD_DOCUMENT)
      : import('../data/veritas-document.data').then((module) => module.VERITAS_DOCUMENT);
    void document.then((html) => {
      if (this.source === source) this.embeddedDocument.set(this.sanitizer.bypassSecurityTrustHtml(html));
    });
  }

  get contentUrl(): SafeResourceUrl {
    let url: string;
    if (this.source === 'developer-page') {
      url = this.developerSlugs.has(this.developerSlug) ? `/imported-developer-${this.developerSlug}.html` : 'about:blank';
    } else if (this.source === 'inference-page') {
      url = this.inferenceSlugs.has(this.inferenceSlug) ? `/imported-inference-${this.inferenceSlug}.html` : 'about:blank';
    } else if (this.source === 'sectigo-supplied') {
      const slugs = new Set(['codeguard-backup', 'positivessl-acme-caas-dv', 'sectigo-acme-certificate-as-a-service', 'sectigo-ev-code-signing', 'sectigo-ev-ssl-multi-domain-ucc', 'hackerguardian-pci-compliance-scanning', 'sectigo-ov-ssl', 'sectigo-ov-ssl-multi-domain-ucc', 'sectigo-ov-ssl-multi-domain-wildcard', 'sectigo-ov-ssl-wildcard', 'sectigo-ssl', 'ssl-installation-service', 'sectigo-ssl-multi-domain-ucc']);
      url = slugs.has(this.sectigoSlug) ? `/imported-sectigo-supplied-${this.sectigoSlug}.html` : 'about:blank';
    } else if (this.source === 'sectigo-detail') {
      url = this.sectigoSlugs.has(this.sectigoSlug) ? `/imported-sectigo-detail-${this.sectigoSlug}.html` : 'about:blank';
    } else if (this.source === 'vps-page') {
      url = this.vpsSlugs.has(this.vpsSlug) ? `/imported-vps-page-${this.vpsSlug}.html` : 'about:blank';
    } else if (this.source === 'consulting') {
      url = this.consultingUrls[this.consultingSlug] ?? 'about:blank';
    } else if (this.source === 'ssl-detail') {
      url = this.sslSlugs.has(this.sslSlug) ? `/imported-${this.sslSlug}.html` : 'about:blank';
      if (this.sslSlug === 'digicert-secure-site-pro-ssl') {
        url += '?v=powered-by-below-ai-2';
      }
    } else {
      url = this.sourceUrls[this.source];
    }
    let safeUrl = this.safeUrls.get(url);
    if (!safeUrl) {
      safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.safeUrls.set(url, safeUrl);
    }
    return safeUrl;
  }

  get contentTitle(): string { return this.sourceTitles[this.source]; }

  ngAfterViewInit(): void {
    const frame = this.frame?.nativeElement;
    if (frame?.contentDocument?.readyState === 'complete') queueMicrotask(() => this.onLoad());
  }

  onLoad(event?: Event): void {
    this.ngOnDestroy();
    const frame = (event?.currentTarget as HTMLIFrameElement | null) ?? this.frame?.nativeElement;
    const doc = frame?.contentDocument;
    const main = doc?.querySelector('main');
    if (doc?.head && !doc.getElementById('xh-pricing-card-styles')) {
      const pricingStyles = doc.createElement('link');
      pricingStyles.id = 'xh-pricing-card-styles';
      pricingStyles.rel = 'stylesheet';
      pricingStyles.href = '/assets/styles/pricing-cards.css';
      doc.head.append(pricingStyles);
    }
    if (doc && this.source !== 'sql-server-comparison' && this.source !== 'windows-server-comparison') useScrollingSectionNavigation(doc);
    if (!frame || !doc || !main) return;
    // These three documents already have their own viewport-aware journey layout.
    if (!['genian-nac', 'cybird', 'veritas'].includes(this.source)) {
      this.cleanup.push(installImportedJourneyLayout(frame));
    }
    const resize = () => {

      if (this.source === 'cybird' || this.source === 'cybird-sections') doc.documentElement.style.setProperty('--cybird-vh', `${window.innerHeight / 100}px`);
      if (this.source === 'veritas') doc.documentElement.style.setProperty('--veritas-vh', `${window.innerHeight / 100}px`);

      const height = `${Math.ceil(main.getBoundingClientRect().height) + 8}px`;
      if (frame.style.height !== height) frame.style.height = height;
    };
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {

      if (this.source !== 'cybird' && this.source !== 'cybird-sections' && this.source !== 'veritas') { resize(); return; }

      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(resize);
    });
    observer.observe(main);
    doc.fonts.ready.then(resize);
    resize();
    const position = () => {
      const top = Math.max(0, -frame.getBoundingClientRect().top + 90);
      doc.querySelectorAll<HTMLElement>('.modal').forEach((modal) => {
        modal.style.position = 'absolute'; modal.style.top = `${top}px`; modal.style.bottom = 'auto';
        modal.style.height = `${Math.max(300, window.innerHeight - 100)}px`;
      });
      const mini = doc.getElementById('mini');
      if (mini) {
        mini.style.position = 'absolute';
        mini.style.top = `${Math.max(0, -frame.getBoundingClientRect().top + window.innerHeight - 100)}px`;
        mini.style.bottom = 'auto';
      }
    };
    const mutations = new MutationObserver(position);
    doc.querySelectorAll('.modal').forEach((modal) =>
      mutations.observe(modal, { attributes: true, attributeFilter: ['class'] }));
    window.addEventListener('scroll', position, { passive: true });
    position();
    const callback = (event: Event) => {
      const topic = (event as CustomEvent<string>).detail || 'Podcast enquiry';

      if (this.source === 'sectigo-catalogue' && topic === 'Sectigo SSL Certificates: 7 Days Free Trial') {
        this.overlay.open('trial');
        return;
      }
      const scopeTitle = (this.source === 'cloud-disaster-recovery-smb' || this.source === 'cloud-disaster-recovery-smb-opening') ? 'Cloud Disaster Recovery for SMB'
        : this.source === 'smb-cloud-desktop' ? 'SMB Cloud Desktop'
        : this.source === 'ai-factory' ? 'AI Factory'
        : this.source === 'nvidia-rtx-pro-4500-blackwell' ? 'NVIDIA RTX PRO 4500 Blackwell'
        : this.source === 'mobile-app-security' ? 'Mobile App Security'
        : this.source === 'data-center-build-services' ? 'Data Center Build Services'
        : this.source === 'vcio-as-a-service' ? 'vCIO as a Service'
        : this.source === 'vcto-as-a-service' ? 'vCTO as a Service'
        : this.source === 'vciso-as-a-service' ? 'vCISO as a Service'
        : this.source === 'vcaio-as-a-service' ? 'vCAIO as a Service'
        : this.source === 'managed-identity-service' ? 'Managed Identity Service'
        : this.source === 'entra-id-backup' ? 'Entra ID Backup'
        : this.source === 'ca-cloud' ? 'CA Cloud'
        : this.source === 'cloud-object-storage' ? 'Cloud Object Storage'
        : this.source === 'microsoft-agent-365' ? 'Microsoft Agent 365'
        : ['druva-licensing-guide', 'veeam-licensing-guide'].includes(this.source) ? this.sourceTitles[this.source]
        : this.source === 'register-a-domain-name' ? 'Register A Domain Name'
        : this.source === 'media-kit' ? 'Media Kit'
        : this.source.startsWith('faceoff-') ? this.sourceTitles[this.source]
        : (this.source === 'ssl-tools' || this.source === 'endpoint-security' || this.source === 'web-application-firewall' || this.source === 'directconnect' || this.source === 'cloudconnect' || this.source === 'public-ip' || this.source === 'bandwidth' || this.source === 'network-security' || this.source === 'smb-digital-transformation' || this.source === 'commvault-overview' || this.source === 'akamai-cloud' || this.source === 'ip-address-mgmt-ipam' || this.source === 'data-security-posture-mgmt' || this.source === 'b2b-data-enrichment' || this.source === 'naam-ai-caller-id' || this.source === 'website-design-packages' || this.source === 'spain-go-to-market-strategy' || this.source === 'france-go-to-market-strategy' || this.source === 'senegal-go-to-market-strategy' || this.source === 'angola-go-to-market-strategy' || this.source === 'fiji-go-to-market-strategy' || this.source === 'trinidad-and-tobago-go-to-market-strategy' || this.source === 'russia-go-to-market-strategy') ? this.sourceTitles[this.source]
        : this.source === 'career-handbook' ? 'Career Handbook'
        : this.source === 'secure-file-transfer' ? 'Secure File Transfer'
        : this.source === 'eccouncil-services' ? 'EC-Council Programs'
        : this.source === 'podcast-catalog' ? 'The XcellHost Podcast'
        : this.source === 'nigeria-ndpa' ? 'Nigeria Data Protection Act (NDPA)'
        : this.source === 'digicert-catalogue' ? 'DigiCert SSL Certificates'
        : this.source === 'smime-certificates' ? 'S/MIME Certificates'
        : this.source.startsWith('ai-training-') ? this.sourceTitles[this.source]
        : this.source === 'microsoft-defender' ? 'Microsoft Defender'
        : this.source in IDENTITY_SECURITY_PAGES ? this.sourceTitles[this.source]
        : ['acronis-cyber-intelligence', 'acronis-cyber-frame', 'acronis-workflow-automation'].includes(this.source) ? this.sourceTitles[this.source]

        : this.source === 'acronis-cyberfit-score' ? 'Acronis #CyberFit Score'
        : this.source === 'purple-team-assessment' ? 'Purple Team Assessment'
        : this.source === 'breach-and-attack-simulation' ? 'Breach & Attack Simulation'
        : this.source === 'digicert-content-trust-manager' ? 'DigiCert Content Trust Manager'
        : this.source === 'digicert-ai-trust-manager' ? 'DigiCert AI Trust Manager'
        : this.source === 'sectigo-supplied' ? doc.querySelector('[data-product]')?.getAttribute('data-product') || ''
        : this.source === 'sectigo-catalogue' ? 'Sectigo SSL Certificates'
        : this.source === 'digicert-dns' ? 'DigiCert DNS'
        : this.source === 'digicert-quantum-central' ? 'DigiCert Quantum Central'
        : ['resilience-operations', 'cloud-operations', 'database-operations', 'network-operations', 'security-operations', 'workspace-operations'].includes(this.source) ? this.sourceTitles[this.source] : '';
      const scopePrefix = scopeTitle + ': ';
      if (scopeTitle && topic.startsWith(scopePrefix)) {
        this.topics.ask(scopeTitle, {
          firstName: '', lastName: '', company: '', email: '', help: 'Request a CallBack',
          details: topic.slice(scopePrefix.length),
        });
      } else {
        this.topics.ask(topic);
      }
      this.overlay.open('callback');
    };
    const add = (event: Event) => {
      const item = (event as CustomEvent).detail;
      if (this.source === 'digicert-catalogue') {
        window.open('/digicert-ssl-certificates/checkout', '_blank', 'noopener');
        return;
      }
      if (this.source === 'sectigo-catalogue') {
        window.open('/sectigo-ssl-certificates/checkout', '_blank', 'noopener');
        return;
      }
      if (this.source === 'bare-metal-servers') {
        window.open('/bare-metal-servers/checkout', '_blank', 'noopener');
        return;
      }
      if (this.source === 'register-a-domain-name' && item.dm) {
        this.cart.add(item.name + ' - ' + (item.dm.type === 'transfer' ? 'Domain Transfer' : 'Domain Registration'), 'INR ' + item.price, 1,
          { unitAmount: item.price, currency: 'INR', locale: 'en-IN', suffix: ' excl. GST', domain: { name: item.name, type: item.dm.type, register: item.dm.reg, renew: item.dm.renew, tld: item.dm.tld } });
        this.cart.open(); return;
      }
      if (this.source === 'eccouncil-services' && Number(item.price) === 0) {
        this.cart.add(item.name + ' - ' + item.sub, 'Quote on request', item.qty);
        this.cart.open();
        return;
      }
      this.cart.add(item.name + ' - ' + item.sub, 'INR ' + item.price, item.qty,
        { unitAmount: item.price, currency: 'INR', locale: 'en-IN', suffix: '' });
      this.cart.open();
    };
    const newsletter = async (event: Event) => {
      if (this.source !== 'whats-new') return;
      const detail = (event as CustomEvent<{
        payload: Record<string, unknown>;
        complete: (result: { ok: boolean; skipped: boolean; ref: string; fallbackUrl: string }) => void;
      }>).detail;
      const result = await this.leads.submit('newsletter', { ...detail.payload, page: '/whats-new' });
      detail.complete({
        ...result,
        fallbackUrl: this.leads.mailtoLink(
          "Subscribe to XcellHost What's New",
          `Please subscribe ${String(detail.payload['email'] ?? '')} to What's New updates.\nInterests: ${String(detail.payload['interests'] || 'All new services')}`,
        ),
      });
    };
    const enquiry = async (event: Event) => {



      if (this.source !== 'qualys-services' && this.source !== 'all-cloudflare-products' && this.source !== 'ai-factory' && this.source !== 'acronis-workflow-automation' && this.source !== 'acronis-ot' && this.source !== 'red-hat' && this.source !== 'email-security-enterprise' && this.source !== 'office-365-e5' && this.source !== 'teams-essentials-frontline' && this.source !== 'office-365-e1-nonprofit' && this.source !== 'cyber-security-audit' && this.source !== 'azure-services' && this.source !== 'aws-services' && this.source !== 'acronis-ransomware-warranty') return;





      const detail = (event as CustomEvent<{
        payload: Record<string, unknown>;
        complete: (result: { ok: boolean; skipped: boolean; ref: string; fallbackUrl: string }) => void;
      }>).detail;
      const qualys = this.source === 'qualys-services';
      const cloudflare = this.source === 'all-cloudflare-products';
      const redHat = this.source === 'red-hat';
      const emailSecurity = this.source === 'email-security-enterprise';
      const office365E5 = this.source === 'office-365-e5';
      const teamsFrontline = this.source === 'teams-essentials-frontline';
      const office365E1Nonprofit = this.source === 'office-365-e1-nonprofit';
      const aiFactory = this.source === 'ai-factory';
      const acronisWarranty = this.source === 'acronis-ransomware-warranty';
      const azureServices = this.source === 'azure-services';
      const awsServices = this.source === 'aws-services';
      const cyberSecurityAudit = this.source === 'cyber-security-audit';
      const workflowAutomation = this.source === 'acronis-workflow-automation';
      const hasSummary = qualys || cloudflare || awsServices || aiFactory || workflowAutomation || emailSecurity || office365E5 || teamsFrontline || office365E1Nonprofit || cyberSecurityAudit || azureServices || acronisWarranty;
      const topic = qualys ? 'Qualys stack quotation' : cloudflare ? 'Cloudflare stack quotation' : awsServices ? 'Amazon Web Services quotation' : aiFactory ? 'AI Factory quotation' : acronisWarranty ? 'Acronis Anti-Ransomware Warranty quotation' : azureServices ? 'Microsoft Azure services quotation' : workflowAutomation ? 'Acronis Workflow Automation quotation' : cyberSecurityAudit ? 'Cyber Security Audit quotation' : office365E1Nonprofit ? 'Office 365 E1 Nonprofit quotation' : teamsFrontline ? 'Teams Essentials for Frontline quotation' : office365E5 ? 'Office 365 E5 quotation' : emailSecurity ? 'Email Security Enterprise quotation' : redHat ? 'Red Hat quotation' : 'Acronis OT quotation';

      const subject = topic + ' request';
      const payload = {
        ...detail.payload,
        message: hasSummary ? detail.payload['summary'] : redHat ? detail.payload['services'] : detail.payload['sizing'],
        topic,




        page: qualys ? '/qualys-services' : cloudflare ? '/all-cloudflare-products' : awsServices ? '/vendor-partners/amazon-web-services' : aiFactory ? '/ai-factory' : acronisWarranty ? '/anti-ransomware-warranty' : azureServices ? '/vendor-partners/microsoft-azure' : workflowAutomation ? '/acronis-workflow-automation' : cyberSecurityAudit ? '/cyber-security-audit' : office365E1Nonprofit ? '/office-365-e1-nonprofit' : teamsFrontline ? '/teams-essentials-frontline' : office365E5 ? '/office-365-e5' : emailSecurity ? '/email-security-enterprise' : redHat ? '/vendor-partners/red-hat' : '/acronis-ot',



      };
      const result = await this.leads.submit('callback', payload);
      detail.complete({
        ...result,
        fallbackUrl: this.leads.mailtoLink(
          subject,
          (hasSummary ? ['name', 'company', 'email', 'phone', 'summary'] : redHat ? ['name', 'company', 'email', 'phone', 'services', 'servers'] : ['name', 'company', 'email', 'phone', 'sizing'])
            .map(key => `${key}: ${String(detail.payload[key] ?? '')}`).join('\n'),
        ),
      });
    };
    const click = (event: Event) => {
      const element = event.target as Element;
      if (this.source === 'digicert-catalogue' || this.source === 'sectigo-catalogue') {
        const kind = element.closest<HTMLElement>('#contact [data-doc-request]')?.dataset['docRequest'];
        if (kind === 'infosheet' || kind === 'presentation') {
          const product = this.source === 'sectigo-catalogue' ? 'Sectigo SSL Certificates' : 'DigiCert SSL Certificates';
          this.docs.ask(kind, product);
          this.overlay.open('doc');
          return;
        }
      }
      const anchor = element.closest<HTMLAnchorElement>('a[href^="#"]');
      const id = element.closest('[data-sel]') ? 'calc' : anchor?.getAttribute('href')?.slice(1);
      const target = id ? doc.getElementById(id) ?? document.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();
      if (this.source === 'cybird' && anchor?.closest('.cybird-section-nav')) {
        doc.querySelectorAll('.cybird-section-nav a').forEach((link) => link.removeAttribute('aria-current'));
        anchor.setAttribute('aria-current', 'location');
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${id}`);
      }
      const frameTop = target.ownerDocument === doc ? frame.getBoundingClientRect().top : 0;
      const anchorOffset = Number.parseFloat(doc.defaultView?.getComputedStyle(doc.documentElement).getPropertyValue('--xh-anchor-offset') || '') || 148;
      window.scrollTo({
        top: window.scrollY + frameTop + target.getBoundingClientRect().top - anchorOffset,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    };
    const trial = () => {
      if (this.source === 'microsoft-defender') this.overlay.open('trial', 'Microsoft Defender');
      else if (this.source === 'entra-id-backup') this.overlay.open('trial', 'Entra ID Backup');
      else if (this.source === 'ca-cloud') this.overlay.open('trial', 'CA Cloud');
      else if (this.source === 'cloud-object-storage') this.overlay.open('trial', 'Cloud Object Storage');
      else if (this.source === 'microsoft-agent-365') this.overlay.open('trial', 'Microsoft Agent 365');
      else if (this.source === 'nigeria-ndpa') this.overlay.open('trial', 'Nigeria Data Protection Act (NDPA)');
      else if (this.source === 'digicert-catalogue') this.overlay.open('trial', 'DigiCert SSL Certificates');
      else if (this.source.startsWith('ai-training-')) this.overlay.open('trial', this.sourceTitles[this.source]);
      else if (this.source in IDENTITY_SECURITY_PAGES) this.overlay.open('trial', this.sourceTitles[this.source]);
      else if (['acronis-cyber-intelligence', 'acronis-cyber-frame', 'acronis-workflow-automation'].includes(this.source)) this.overlay.open('trial', this.sourceTitles[this.source]);
    };
    const identityEnquiry = async (event: Event) => {
      if (!(this.source in IDENTITY_SECURITY_PAGES)) return;
      const detail = (event as CustomEvent<{
        payload: Record<string, unknown>;
        complete: (result: { ok: boolean; skipped: boolean; ref: string; fallbackUrl: string }) => void;
      }>).detail;
      const topic = this.sourceTitles[this.source] + ' enquiry';
      const result = await this.leads.submit('callback', {
        ...detail.payload, topic, page: '/' + this.source, message: detail.payload['summary'],
      });
      detail.complete({ ...result, fallbackUrl: this.leads.mailtoLink(topic,
        Object.entries(detail.payload).map(([key, value]) => `${key}: ${String(value ?? '')}`).join('\n')) });
    };

    const trainingEnquiry = (event: Event) => {
      const catalogue = this.source === 'trinidad-and-tobago-go-to-market-strategy' || this.source === 'senegal-go-to-market-strategy' || this.source === 'angola-go-to-market-strategy' || this.source === 'fiji-go-to-market-strategy' || this.source === 'ssl-tools' || this.source === 'endpoint-security' || this.source === 'web-application-firewall' || this.source === 'directconnect' || this.source === 'cloudconnect' || this.source === 'public-ip' || this.source === 'bandwidth' || this.source === 'network-security' || this.source === 'smb-digital-transformation' || this.source === 'commvault-overview' || this.source === 'akamai-cloud' || this.source === 'ip-address-mgmt-ipam' || this.source === 'data-security-posture-mgmt' || this.source === 'b2b-data-enrichment' || this.source === 'naam-ai-caller-id' || this.source === 'website-design-packages' || this.source === 'eccouncil-services' || this.source === 'podcast-catalog' || this.source.endsWith('-licensing-guide') || this.source === 'smart-manufacturing' || this.source === 'microsoft-services' || this.source === 'digicert-services' || this.source === 'geotrust-services' || this.source === 'sectigo-services' || this.source === 'kaspersky-services' || this.source === 'sentinelone-services' || this.source === 'opentext-services' || this.source === 'cybird-services' || this.source === 'fortinet-services' || this.source === 'hpe-services' || this.source === 'all-paloalto-products' || this.source === 'veeam-services' || this.source === 'dell-services' || this.source === 'oracle-cloud-services' || this.source === 'ibm-multicloud-services' || this.source === 'dpo-genie365-services';
      if (!catalogue && !this.source.startsWith('ai-training-')) return;
      const values = (event as CustomEvent<Record<string, string>>).detail;
      const [firstName = '', ...lastName] = (values['name'] || '').trim().split(/\s+/);
      this.topics.ask(this.sourceTitles[this.source], {
        firstName, lastName: lastName.join(' '), company: values['company'] || values['org'] || '', email: values['email'] || '',
        phone: values['phone'] || '', help: 'Request a CallBack',
        details: (this.source === 'podcast-catalog' ? 'Podcast launch notification request\n' : catalogue ? this.sourceTitles[this.source] + ' quotation\n' : 'Training enrolment request\n') + Object.entries(values).filter(([key]) => !['name', 'company', 'email', 'phone'].includes(key)).map(([key, value]) => key + ': ' + value).join('\n'),
      });
      this.overlay.open('callback');
    };
    doc.addEventListener('import-training-enquiry', trainingEnquiry);

    const marketplaceEnquiry = async (event: Event) => {
      if (this.source !== 'amd-mi300' && this.source !== 'asset-tokenization-platform' && this.source !== 'fractional-chief-ai-officer' && this.source !== 'ai-adoption-framework' && this.source !== 'ai-training-educators' && this.source !== 'ai-training-live-online') return;
      const detail = (event as CustomEvent<{
        payload: Record<string, unknown>;
        complete: (result: { ok: boolean; skipped: boolean; ref: string; fallbackUrl: string }) => void;
      }>).detail;
      const topic = this.sourceTitles[this.source] + ' enquiry';
      const page = this.source === 'ai-training-educators' ? '/ai-training-for-educators'
        : this.source === 'ai-training-live-online' ? '/synapsem-ai-training-live-online' : '/' + this.source;
      const result = await this.leads.submit('callback', {
        ...detail.payload, topic, page, message: detail.payload['summary'],
      });
      detail.complete({ ...result, fallbackUrl: this.leads.mailtoLink(topic,
        Object.entries(detail.payload).map(([key, value]) => `${key}: ${String(value ?? '')}`).join('\n')) });
    };
    doc.addEventListener('import-marketplace-enquiry', marketplaceEnquiry);

    doc.addEventListener('import-identity-enquiry', identityEnquiry);
    doc.addEventListener('import-trial', trial);
    doc.addEventListener('import-callback', callback);
    const openDomainCart = () => { if (['register-a-domain-name', 'devsecops', 'cloudops', 'dataops'].includes(this.source)) this.cart.open(); };
    doc.addEventListener('import-cart-open', openDomainCart);
    doc.addEventListener('import-cart', add);
    doc.addEventListener('import-newsletter', newsletter);
    doc.addEventListener('import-enquiry', enquiry);
    doc.addEventListener('click', click);
    this.cleanup.push(
      () => observer.disconnect(), () => cancelAnimationFrame(resizeFrame), () => mutations.disconnect(),
      () => window.removeEventListener('scroll', position),
      () => doc.removeEventListener('import-trial', trial),
      () => doc.removeEventListener('import-training-enquiry', trainingEnquiry),
      () => doc.removeEventListener('import-identity-enquiry', identityEnquiry),
      () => doc.removeEventListener('import-marketplace-enquiry', marketplaceEnquiry),
      () => doc.removeEventListener('import-callback', callback),
      () => doc.removeEventListener('import-cart-open', openDomainCart),
      () => doc.removeEventListener('import-cart', add),
      () => doc.removeEventListener('import-newsletter', newsletter),
      () => doc.removeEventListener('import-enquiry', enquiry),
      () => doc.removeEventListener('click', click),
    );
  }

  ngOnDestroy(): void { this.cleanup.forEach((fn) => fn()); this.cleanup = []; }
}

