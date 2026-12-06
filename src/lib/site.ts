export const site = {
  name: "Shehriqa",
  // Canonical origin for SEO (canonical links, sitemap, robots, JSON-LD). SITE_URL is set per environment
  // (today the Vercel URL); the fallback is the planned domain.
  url: (process.env.SITE_URL || "https://shehriqa.com").replace(/\/+$/, ""),
  tagline: "The PR agency that turns press into profit",
  description:
    "Shehriqa is an international PR agency turning press features into authority, inbound leads, and business growth that scales over time.",
  // The live site's "Talk to PR Expert" link (310 of 311 pages). TODO(owner): confirm it is current, or swap in a
  // company-owned scheduling link.
  bookingUrl: "https://calendly.com/ushna-r/strategy-call/",
  // TODO(owner): add a real phone number; the live site has none.
  phone: null as string | null,
  email: "hey@shehriqa.com",
  stats: [
    { value: "2,500+", label: "Clients served" },
    { value: "45+", label: "Countries" },
    { value: "3,500+", label: "Media partners" },
    { value: "7,500+", label: "Articles published" },
  ],
  offices: [
    { city: "Austin, TX", country: "United States", address: "5900 Balcones Drive #16666, Austin, TX 78731" },
    { city: "Calgary, AB", country: "Canada", address: "127 Masters Link SE, Calgary, AB T3M 1Y1" },
    { city: "London", country: "United Kingdom", address: "11 Broadway, London SW1H 0AZ" },
  ],
  team: [
    { dept: "Inquiries", name: "Peter Muller", role: "Manager, Inquiries", email: "hey@shehriqa.com" },
    { dept: "Partners", name: "Kevin Homan", role: "VP, Partnerships", email: "partnership@shehriqa.com" },
    { dept: "Sales", name: "Xiomara Wilson", role: "VP, Sales", email: "xiomara@shehriqa.com" },
    { dept: "Press", name: "Ushna R.", role: "Manager, Public Relations", email: "ushna@shehriqa.com" },
  ],
  socials: [
    { label: "LinkedIn", href: "https://linkedin.com/company/pressiqa" },
    { label: "Instagram", href: "https://instagram.com/pressiqa_official" },
    { label: "X", href: "https://x.com/pressiqa" },
    { label: "Facebook", href: "https://facebook.com/pressiqa" },
  ],
};

export type NavLink = { label: string; href: string };
export type NavGroup = { label: string; href: string; blurb: string; links: NavLink[] };

export const nav: { groups: NavGroup[]; links: NavLink[] } = {
  groups: [
    {
      label: "Services",
      href: "/services/",
      blurb: "Media support from start to finish that builds trust, visibility, and authority.",
      links: [
        { label: "Media Placements", href: "/services/media-placements/" },
        { label: "TV Appearances", href: "/services/tv-appearances/" },
        { label: "Digital PR", href: "/services/digital-pr/" },
        { label: "Magazine Cover", href: "/services/magazine-cover/" },
        { label: "Podcast Interviews", href: "/services/podcast-interviews/" },
        { label: "Thought Leadership", href: "/services/thought-leadership/" },
        { label: "Personal Branding", href: "/services/personal-branding-agency/" },
        { label: "Media Relations", href: "/services/media-relations/" },
        { label: "Reputation Management", href: "/services/reputation-management/" },
        { label: "Crisis Management", href: "/services/crisis-management/" },
        { label: "Enterprise PR", href: "/services/enterprise-public-relations/" },
        { label: "SEO Services", href: "/services/seo-services/" },
      ],
    },
    {
      label: "Industries",
      href: "/industries/",
      blurb: "PR shaped for your sector, so your message stays relevant and easy to trust.",
      links: [
        { label: "Business", href: "/industries/business-pr-agency/" },
        { label: "Technology", href: "/industries/technology-pr-agency/" },
        { label: "AI", href: "/industries/ai-pr-agency/" },
        { label: "Finance", href: "/industries/financial-pr-agency/" },
        { label: "Fintech", href: "/industries/fintech-pr-agency/" },
        { label: "Healthcare", href: "/industries/healthcare-pr-agency/" },
        { label: "Lifestyle", href: "/industries/lifestyle-pr-agency/" },
        { label: "Entertainment", href: "/industries/entertainment-pr-agency/" },
        { label: "Real Estate", href: "/industries/real-estate-pr-agency/" },
        { label: "Travel", href: "/industries/travel-pr-agency/" },
      ],
    },
    {
      label: "Get Featured",
      href: "/magazines/",
      blurb: "Placements in trusted publications that earn credibility and recognition.",
      links: [
        { label: "Forbes", href: "/magazines/get-featured-in-forbes/" },
        { label: "Fortune", href: "/magazines/get-featured-in-fortune/" },
        { label: "Business Insider", href: "/magazines/get-featured-on-business-insider/" },
        { label: "USA Today", href: "/magazines/get-featured-in-usa-today/" },
        { label: "Reuters", href: "/magazines/get-featured-in-reuters/" },
        { label: "TIME", href: "/magazines/get-featured-in-time/" },
        { label: "Yahoo Finance", href: "/magazines/get-featured-in-yahoo-finance/" },
        { label: "Entrepreneur", href: "/magazines/get-featured-in-entrepreneur/" },
        { label: "WIRED", href: "/magazines/get-featured-in-wired/" },
        { label: "MSN News", href: "/magazines/get-featured-in-msn-news/" },
      ],
    },
    {
      label: "Locations",
      href: "/locations/",
      blurb: "Local market knowledge with national and international media reach.",
      links: [
        { label: "New York", href: "/locations/pr-agency-new-york/" },
        { label: "Los Angeles", href: "/locations/pr-agency-los-angeles/" },
        { label: "Austin", href: "/locations/pr-agency-austin/" },
        { label: "Chicago", href: "/locations/pr-agency-chicago/" },
        { label: "Dallas", href: "/locations/pr-agency-dallas/" },
        { label: "Houston", href: "/locations/pr-agency-houston/" },
        { label: "Miami", href: "/locations/pr-agency-miami/" },
        { label: "San Francisco", href: "/locations/pr-agency-san-francisco/" },
        { label: "Seattle", href: "/locations/pr-agency-seattle/" },
        { label: "Boston", href: "/locations/pr-agency-boston/" },
      ],
    },
  ],
  links: [
    { label: "Case Studies", href: "/case-studies/" },
    { label: "Testimonials", href: "/client-testimonials/" },
    { label: "Blog", href: "/blog/" },
    { label: "About", href: "/about-us/" },
  ],
};
