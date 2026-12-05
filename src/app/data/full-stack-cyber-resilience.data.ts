export const FULL_STACK_CYBER_RESILIENCE_HEADING = 'Full Stack Cyber Resilience';

export const FULL_STACK_CYBER_RESILIENCE_SERVICES = [
  {
    slug: 'brand-monitoring-and-takedown',
    title: 'Brand Monitoring & Takedown',
    desc: 'Monitor brand impersonation and get support removing fraudulent sites and domains.',
  },
  {
    slug: 'attack-surface-monitoring',
    title: 'Attack Surface Monitoring',
    desc: 'Discover internet-facing assets and monitor changes in exposure.',
  },
  {
    slug: 'ai-soc',
    title: 'AI SOC',
    desc: 'Explore AI-assisted security monitoring, alert investigation and incident response.',
  },
  {
    slug: 'dark-web-monitoring-service',
    title: 'Dark Web Monitoring',
    desc: 'Get early warnings about exposed credentials and leaked company data.',
  },
  {
    slug: 'vapt',
    title: 'VAPT',
    desc: 'Assess vulnerabilities and prioritise remediation across your systems.',
  },
  {
    slug: 'phishing-simulation-llm',
    title: 'Phishing Simulation + LLM',
    desc: 'Explore managed phishing simulations and employee awareness training.',
  },
  {
    slug: 'risk-monitoring',
    title: 'Risk Monitoring',
    desc: 'Track external digital exposure and risks to your organisation.',
  },
  {
    slug: 'third-party-risk-management-service',
    title: 'Third-Party Risk Management',
    desc: 'Monitor supplier security and prioritise third-party risks.',
  },
  {
    slug: 'workforce-risk-management',
    title: 'Workforce Risk Management',
    desc: 'Measure employee security risk and target awareness training where it is needed.',
  },
  {
    slug: 'threat-intelligence-service',
    title: 'Threat Intelligence',
    desc: 'Track emerging threats relevant to your organisation.',
  },
  {
    slug: 'cyber-risk-quantification',
    title: 'Cyber Risk Quantification',
    desc: 'Speak with our team about estimating the financial impact of cyber risk.',
  },
  {
    slug: 'grc',
    title: 'GRC',
    desc: 'Manage governance, risk and compliance controls and evidence.',
  },
].map(({ slug, title, desc }) => ({
  title,
  href: `/${slug}`,
  pill: null,
  desc,
}));
