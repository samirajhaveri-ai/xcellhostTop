import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'xh-advanced-edr-trust',
  standalone: true,
  template: `
    <section class="edr-extra" aria-labelledby="advancedEdrSecurityTitle">
      <header><span>Security &amp; compliance</span><h2 id="advancedEdrSecurityTitle">Security &amp; Compliance — Advanced Endpoint Security (EDR)</h2>
        <p>Endpoint agents talk to the console over TLS 1.3 and are signed, so a tampered agent will not run. Detection telemetry stays in Indian datacenters for customers on our India tenancy — relevant if DPDPA or RBI localisation applies to you. Console access is role-based with 2FA enforced, and every response action taken on an endpoint is logged with the operator's name, because 'who isolated the CEO's laptop' is a question that eventually gets asked.</p></header>
      <div class="edr-facts">
        <article><b>Agent Integrity</b><span>Code-signed, tamper protection enabled</span></article>
        <article><b>Console Access</b><span>Role-based, 2FA enforced</span></article>
        <article><b>Action Audit</b><span>Every isolation and rollback logged by operator</span></article>
        <article><b>Telemetry Residency</b><span>India tenancy available</span></article>
        <article><b>Framework Mapping</b><span>MITRE ATT&amp;CK</span></article>
        <article><b>Deployment</b><span>Single agent, alongside Acronis backup</span></article>
      </div>
      <p class="edr-proof">XcellHost is ISO 27001 and ISO 20000-1 certified · Indian Tier-4 datacenters · DPDPA and RBI aligned · 24×7 NOC and SOC.</p>
    </section>
    <section class="edr-extra" aria-labelledby="advancedEdrWhyTitle">
      <header><h2 id="advancedEdrWhyTitle">Why XcellHost for Advanced Endpoint Security (EDR)</h2></header>
      <div class="edr-why">
        <article><b>Since 1999</b><span>27 years running production cloud for Indian businesses</span></article>
        <article><b>Tier-4 Indian DCs</b><span>Your data stays in India — RBI &amp; DPDPA friendly</span></article>
        <article><b>Free Migration</b><span>We move you across, with a zero-downtime method</span></article>
        <article><b>99.95% Uptime SLA</b><span>Written into the contract, watched by our NOC</span></article>
        <article><b>24×7 Real Engineers</b><span>Phone, WhatsApp, ticket — English &amp; Hindi</span></article>
        <article><b>One Partner</b><span>Cloud, security and support under one roof</span></article>
      </div>
    </section>
    <section class="edr-extra" aria-labelledby="advancedEdrReviewsTitle">
      <header><h2 id="advancedEdrReviewsTitle">What Customers Say</h2></header>
      <div class="edr-reviews">
        <article><span class="edr-initials">AM</span><h3>Aakash Mehta</h3><b>IT Manager, Manufacturing Company</b><p class="edr-stars">★★★★★</p><p>We have much better visibility across our employee devices now. Suspicious activity is easier to spot, and our team can respond quickly when something unusual occurs.</p></article>
        <article><span class="edr-initials">SK</span><h3>Sneha Kulkarni</h3><b>Head of IT, Logistics Company</b><p class="edr-stars">★★★★★</p><p>Managing security across multiple endpoints has become much simpler. Centralized monitoring saves our team time, while clear alerts help us focus on important threats.</p></article>
        <article><span class="edr-initials">RA</span><h3>Rohit Agarwal</h3><b>Operations Director, Financial Services</b><p class="edr-stars">★★★★★</p><p>The behavioral approach gives us more confidence than relying on traditional antivirus alone. We can identify unusual activity earlier and take action before it affects our operations.</p></article>
      </div>
    </section>
  `,
  styles: [`
    :host{display:block}.edr-extra{margin:44px 0;padding:32px;border:1px solid #DCE5F2;border-radius:20px;background:#fff;color:#041E42}
    header{max-width:900px;margin-bottom:22px}header>span{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#1565D8}
    h2{font-size:clamp(24px,3vw,34px);margin:0 0 12px}header p{margin:0;color:#56607a;line-height:1.65}
    .edr-facts,.edr-why,.edr-reviews{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
    .edr-facts article,.edr-why article,.edr-reviews article{padding:18px;border-radius:14px;background:#F2F6FC;border:1px solid #DCE5F2}
    .edr-facts article,.edr-why article{display:grid;gap:5px}.edr-facts b,.edr-why b{font-weight:700}.edr-facts span,.edr-why span{font-size:14px;color:#51607A}
    .edr-proof{margin:18px 0 0;font-size:14px;font-weight:600;color:#34415d}
    .edr-reviews h3{margin:4px 0;font-size:18px}.edr-reviews article>b{font-size:13px;color:#51607A}.edr-reviews article>p:last-child{margin-bottom:0;color:#51607A}
    .edr-initials{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#E8F0FD;color:#1565D8;font-weight:800}.edr-stars{margin:5px 0;color:#3B82F6;letter-spacing:.08em}
    @media(max-width:760px){.edr-facts,.edr-why,.edr-reviews{grid-template-columns:1fr}.edr-extra{padding:22px}}
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdvancedEdrTrustComponent {}
