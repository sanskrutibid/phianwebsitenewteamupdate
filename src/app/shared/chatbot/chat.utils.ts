import {
  COMPANY_PROFILE, FAQ_DATABASE, FION_CONFIG, INDUSTRY_STRATEGIES, SERVICE_PILLARS, ServicePillar,
} from './chat.knowledge';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: number;
  isError?: boolean;
}

export interface LeadFormInput {
  fullName: string; businessName: string; industry: string; city: string; phone: string; email: string;
  requiredService: string; businessWebsite: string; monthlyBudget: string; mainChallenge: string;
}
export type LeadErrors = Partial<Record<keyof LeadFormInput, string>>;

export const EMPTY_LEAD: LeadFormInput = {
  fullName: '', businessName: '', industry: '', city: '', phone: '', email: '',
  requiredService: '', businessWebsite: '', monthlyBudget: '', mainChallenge: '',
};

/* ---------------- WhatsApp ---------------- */
export function buildWhatsAppUrl(number: string, message: string): { isConfigured: boolean; url: string | null } {
  const digits = String(number || '').replace(/\D/g, '');
  if (digits.length < 10) return { isConfigured: false, url: null };
  return { isConfigured: true, url: `https://wa.me/${digits}?text=${encodeURIComponent(message)}` };
}

/* ---------------- what the visitor has told us so far ---------------- */
const CITIES = ['Nagpur', 'Mumbai', 'Pune', 'Kolkata', 'Delhi', 'Bangalore', 'Bengaluru', 'Hyderabad', 'Chennai', 'Ahmedabad', 'Jaipur', 'Raipur', 'Indore', 'Bhopal', 'Lucknow', 'Surat', 'Nashik', 'Aurangabad', 'Amravati', 'Wardha', 'Chandrapur', 'Gurgaon', 'Noida'];
const INDUSTRY_WORDS: [RegExp, string][] = [
  [/dental|dentist/i, 'Dental Clinics'], [/hospital|clinic|doctor|healthcare/i, 'Hospitals and Clinics'],
  [/coaching|tuition/i, 'Coaching Institutes'], [/school|college|university/i, 'Schools and Colleges'],
  [/restaurant|cafe|caf\u00e9|food/i, 'Restaurants and Cafes'], [/hotel|resort|banquet/i, 'Hotels'],
  [/e-?commerce|online store|shopify/i, 'E-commerce'], [/retail|shop|store/i, 'Retail Stores'],
  [/real estate|builder|property|flat|plot/i, 'Real Estate'], [/car service|workshop|garage/i, 'Car Service Centers'],
  [/dealership|showroom|automobile|car dealer/i, 'Automobile Dealerships'], [/manufactur|factory/i, 'Manufacturing Companies'],
  [/software|saas/i, 'Software Companies'], [/it company|it services/i, 'IT Companies'], [/startup/i, 'Startups'],
  [/b2b/i, 'B2B Businesses'], [/consultant|advisor|ca firm|lawyer/i, 'Professional Consultants'],
  [/gym|fitness/i, 'Gyms and Fitness Centers'], [/salon|beauty|spa/i, 'Beauty Salons'],
  [/d2c|brand store/i, 'D2C Brands'], [/fmcg/i, 'FMCG Brands'],
];
const GOAL_WORDS: [RegExp, string][] = [
  [/lead|enquir|patient|customer|sales|admission|client/i, 'Lead Generation'], [/seo|google map|ranking|geo\b/i, 'SEO & GEO'],
  [/telecall|voice agent|calling/i, 'AI Telecalling'], [/pr\b|press|media coverage|reputation|review/i, 'PR & Reputation'],
  [/ads|meta|facebook|instagram|google ads|performance/i, 'Performance Marketing'], [/website|landing page/i, 'Website'],
  [/brand|logo|identity/i, 'Branding'], [/chatbot|automation|whatsapp/i, 'AI Automation'],
];

export function extractContextSignals(messages: ChatMessage[]): { detectedIndustry: string; detectedCity: string; detectedGoal: string } {
  const text = messages.filter(m => m.role === 'user').map(m => m.text).join(' \n ');
  const industry = INDUSTRY_WORDS.find(([re]) => re.test(text))?.[1] || '';
  const city = CITIES.find(c => new RegExp('\\b' + c + '\\b', 'i').test(text)) || '';
  const goal = GOAL_WORDS.find(([re]) => re.test(text))?.[1] || '';
  return { detectedIndustry: industry, detectedCity: city, detectedGoal: goal };
}

/* ---------------- lead form validation ---------------- */
const clean = (s: string, max: number) => String(s || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export function validateLeadForm(f: LeadFormInput): { valid: boolean; errors: LeadErrors; sanitized: LeadFormInput } {
  const s: LeadFormInput = {
    fullName: clean(f.fullName, 120), businessName: clean(f.businessName, 160), industry: clean(f.industry, 80),
    city: clean(f.city, 80), phone: clean(f.phone, 24), email: clean(f.email, 160),
    requiredService: clean(f.requiredService, 120), businessWebsite: clean(f.businessWebsite, 200),
    monthlyBudget: clean(f.monthlyBudget, 60), mainChallenge: String(f.mainChallenge || '').trim().slice(0, 1200),
  };
  const e: LeadErrors = {};
  if (s.fullName.length < 2) e.fullName = 'Please enter your full name.';
  if (s.businessName.length < 2) e.businessName = 'Please enter your business name.';
  if (!s.industry) e.industry = 'Please select your industry.';
  if (s.city.length < 2) e.city = 'Please enter your city.';
  if (s.phone && (!/^[0-9+()\-\s]{8,20}$/.test(s.phone) || s.phone.replace(/\D/g, '').length < 10)) e.phone = 'Please enter a valid phone number.';
  if (!/^\S+@\S+\.\S+$/.test(s.email)) e.email = 'Please enter a valid email address.';
  if (!s.requiredService) e.requiredService = 'Please choose a service.';
  if (s.businessWebsite && !/^https?:\/\/\S+\.\S+/i.test(s.businessWebsite)) e.businessWebsite = 'Start the website with https://';
  return { valid: Object.keys(e).length === 0, errors: e, sanitized: s };
}

/* ---------------- "do you serve my city / state / country?" ----------------
   ANY place question (Pune, Bangalore, any state, USA, UAE, UK ... anywhere in the world) gets the SAME fixed answer:
   FION_CONFIG.globalServiceMessage. It is checked before the AI and before the Q&A bank, so the wording never changes. */
const GS_PLACE = /\b(bangalore|bengaluru|mumbai|pune|delhi|new delhi|hyderabad|chennai|kolkata|calcutta|ahmedabad|jaipur|lucknow|indore|bhopal|raipur|surat|nashik|goa|kochi|cochin|chandigarh|gurgaon|gurugram|noida|patna|ranchi|bhubaneswar|guwahati|coimbatore|nagpur|thane|vadodara|baroda|rajkot|kanpur|varanasi|agra|visakhapatnam|vizag|mysore|mysuru|mangalore|trivandrum|thiruvananthapuram|dehradun|jodhpur|udaipur|amritsar|ludhiana|jabalpur|gwalior|aurangabad|kolhapur|nanded|amravati|akola|wardha|bilaspur|durg|bhilai|jamshedpur|siliguri|howrah|india|maharashtra|karnataka|tamil nadu|kerala|gujarat|rajasthan|punjab|haryana|uttar pradesh|madhya pradesh|chhattisgarh|bihar|jharkhand|odisha|orissa|assam|telangana|andhra|west bengal|uttarakhand|himachal|kashmir|state|states|city|cities|town|towns|village|district|shahar|shehar|sheher|usa|u\.s\.a|america|united states|uk|u\.k|london|england|europe|dubai|abu dhabi|sharjah|uae|gulf|middle east|canada|toronto|australia|sydney|melbourne|new zealand|singapore|malaysia|germany|france|italy|spain|netherlands|ireland|japan|china|hong kong|nepal|bangladesh|sri lanka|pakistan|saudi|qatar|kuwait|oman|bahrain|africa|nigeria|kenya|south africa|asia|new york|california|texas|abroad|overseas|international|internationally|foreign|global|globally|worldwide|world|country|countries|nation|videsh|bahar|outside|other city|other state)\b/i;
const GS_AVAIL = /\b(provide|provides|providing|available|availability|serve|serves|serving|service|services|work|works|working|operate|operates|operating|offer|offers|offering|hire|support|handle|manage|clients?|dete|deta|karte|karta|karti|milti|milta|milegi|sakte|presence|remote|remotely|based|office|branch|team)\b/i;
const GS_SKIP = /\b(price|pricing|cost|costs|charge|charges|fee|fees|kitna|kitne|quote|package|packages|budget|salary|job|jobs|career|careers|vacancy|vacancies|intern|internship|hiring)\b/i;
export function globalServiceAnswer(question: string): string | null {
  const q = String(question || '').trim();
  if (!q || q.length > 220 || GS_SKIP.test(q)) return null;
  return GS_PLACE.test(q) && GS_AVAIL.test(q) ? FION_CONFIG.globalServiceMessage : null;
}

/* ---------------- offline answers (used only when the AI server cannot be reached) ---------------- */
const PILLAR_WORDS: [RegExp, string][] = [
  [/telecall|voice agent|ai call|calling/i, 'ai-telecalling'], [/lead gen|leads?\b|enquir/i, 'lead-generation'],
  [/seo|geo\b|google map|ranking|ai search|chatgpt/i, 'seo'], [/reel|social|instagram|content|creative|shoot|video/i, 'social-media'],
  [/ads?\b|meta|facebook|google ads|performance|ppc|roas/i, 'paid-ads'], [/website|web site|landing|e-?commerce store/i, 'website-development'],
  [/brand|logo|identity|positioning/i, 'branding-content'], [/automation|chatbot|crm|whatsapp/i, 'business-automation'],
  [/\bpr\b|press|reputation|media coverage|review|linkedin/i, 'pr-reputation'],
];

function pillarAnswer(p: ServicePillar): string {
  return [
    `## ${p.name}`, p.tagline, '', p.summary, '', '**How it works**',
    ...p.howItWorks.map(h => `- ${h}`), '', `**Why it matters:** ${p.whyItMatters}`, '',
    'Want our team to scope this for your business? Tap **Book a Consultation** above.',
  ].join('\n');
}

export function localAnswer(question: string): string {
  const q = question.toLowerCase();
  const c = COMPANY_PROFILE;

  const g = globalServiceAnswer(question);
  if (g) return g;
  if (/^(hi|hello|hey|namaste|hii+)\b/.test(q.trim()))
    return 'Hello! 👋 I\'m Phian AI. Tell me your business type and city, and what you want more of (leads, patients, admissions, sales), and I\'ll suggest a plan.';
  if (/guarant|assure|promise/.test(q)) return FION_CONFIG.guaranteePolicyResponse;
  if (/price|pricing|cost|package|quote|charges|fees|budget|kitna|rate/.test(q)) return FION_CONFIG.customPackagesResponse + '\n\nTap **Book a Consultation** above and we will get back to you.';
  if (/contact|phone|call you|number|email|address|office|location|where/.test(q))
    return ['## Reach Phian Infotec', ...c.offices.map(o => `- **${o.label}:** ${o.address}`), `- **Phone:** ${c.contact.phones.join(' / ')}`, `- **Email:** ${c.contact.emails[0]}`].join('\n');
  if (/how long|timeline|time (does|will)|kitne din|duration/.test(q))
    return ['## Typical timelines', `- **Brand identity:** ${c.timelines.brandIdentity}`, `- **Website:** ${c.timelines.website}`, `- **Retainers:** ${c.timelines.retainers}`, `- **Performance ads:** ${c.timelines.performanceAds}`, `- **SEO & GEO:** ${c.timelines.seoAndGeo}`].join('\n');
  if (/who (are|is)|about (you|phian)|what (do|does) (you|phian)|founder|since/.test(q))
    return [`## About ${c.brandName}`, `Founded in ${c.foundedYear} by ${c.founder.name}, ${c.coverage}`, '', ...c.experienceMetrics.map(m => `- ${m}`)].join('\n');
  if (/case stud|clients?\b|portfolio|work you/.test(q))
    return ['## Brands we have worked with', ...c.featuredCaseStudies.map(s => `- **${s.client}:** ${s.work}`)].join('\n');

  // industry
  const ind = INDUSTRY_STRATEGIES.find(i => q.includes(i.name.toLowerCase()) || q.includes(i.id.replace(/-/g, ' ')) ||
    INDUSTRY_WORDS.some(([re, name]) => name === i.name && re.test(q)));
  if (ind)
    return [`## Growth plan: ${ind.name}`, ind.acquisitionStrategy, '', '**Common problems we fix**', ...ind.challenges.map(x => `- ${x}`), '', '**Recommended services**', ...ind.recommendedServices.map(x => `- ${x}`), '', `**First step:** ${ind.nextSteps}`].join('\n');

  // service pillar
  const hit = PILLAR_WORDS.find(([re]) => re.test(q));
  if (hit) { const p = SERVICE_PILLARS.find(x => x.id === hit[1]); if (p) return pillarAnswer(p); }

  // faq
  const words = q.split(/\W+/).filter(w => w.length > 3);
  let best: { a: string; score: number } | null = null;
  for (const cat of FAQ_DATABASE) for (const it of cat.items) {
    const score = words.filter(w => it.q.toLowerCase().includes(w)).length;
    if (score > (best?.score || 0)) best = { a: it.a, score };
  }
  if (best && best.score >= 2) return best.a;

  if (/grow|business|marketing|sales|help/.test(q))
    return ['## How we grow a business', ...c.fiveStepMethod.map((s, i) => `${i + 1}. **${s.step}:** ${s.detail}`), '', 'Tell me your **industry**, **city** and **main goal**, and I\'ll suggest where to start.'].join('\n');

  return 'I can help with **PR & Reputation**, **Performance Marketing**, **AI Telecalling**, **SEO & GEO**, **Websites & CRM**, **Branding** and **lead generation**. Tell me about your business (industry, city, goal), or tap **Talk to Our Team** and a specialist will call you.';
}
