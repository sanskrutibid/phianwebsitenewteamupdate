// Careers "Apply" mail server: receives the form + resume from the website and emails it to HR.
// Run:  cd server && npm install && cp .env.example .env  (fill SMTP details)  &&  npm start
// Check it works any time:  http://YOUR-SITE/api/health   (shows "mail: ready" when the mailbox login is correct)
const express = require('express');
const multer = require('multer');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

// tiny .env loader (no extra package needed)
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(l => {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch { /* no .env file: use real environment variables */ }

const PORT = Number(process.env.PORT || 3000);
const MAIL_TO = 'hr@phianinfotec.com';   // Careers applications always go to hr@
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : SMTP_PORT === 465;
const FROM_USER = process.env.SMTP_USER || MAIL_TO;
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000,
});

let mailReady = false, mailError = 'not checked yet';
const verify = () => transporter.verify().then(
  () => { mailReady = true; mailError = ''; console.log('Mail login OK. Applications go to ' + MAIL_TO); },
  e => { mailReady = false; mailError = (e && e.message) || 'unknown'; console.error('MAIL LOGIN FAILED: ' + mailError + '  (check SMTP_HOST / SMTP_USER / SMTP_PASS in server/.env)'); }
);
verify(); setInterval(verify, 10 * 60 * 1000).unref();

// Chatbot mail (Book a Consultation + unanswered questions) uses its own mailbox: support@phianinfotec.com
const BOT_USER = process.env.BOT_SMTP_USER || 'support@phianinfotec.com';
const botTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: { user: BOT_USER, pass: process.env.BOT_SMTP_PASS },
  connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000,
});
const verifyBot = () => botTransporter.verify().then(
  () => console.log('Chatbot mail login OK. Chatbot mail goes to support@phianinfotec.com'),
  e => console.error('CHATBOT MAIL LOGIN FAILED: ' + ((e && e.message) || 'unknown') + '  (check BOT_SMTP_PASS in server/.env)')
);
verifyBot(); setInterval(verifyBot, 10 * 60 * 1000).unref();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clean = s => String(s || '').replace(/[\r\n]+/g, ' ').trim();   // no line breaks in header fields (stops mail-header injection)
const hits = new Map(); // simple limit: 6 applications per hour per IP

const app = express();
app.set('trust proxy', 1);

// ================= Phian AI chatbot (website chat window) =================
// POST /api/chat   streams the AI reply (Google Gemini) to the chat window
// POST /api/leads  emails the "Book a Consultation / Request a Callback" form to LEADS_TO
// Needs in server/.env:  GEMINI_API_KEY=...   (optional: GEMINI_MODEL, LEADS_TO).  Node 18+ (uses built-in fetch).
app.use(['/api/chat', '/api/leads'], express.json({ limit: '60kb' }));

let KNOW = null;
for (const f of [path.join(__dirname, 'chat-knowledge.json'), path.join(__dirname, '..', 'src', 'chat-knowledge.json')]) {
  try { KNOW = JSON.parse(fs.readFileSync(f, 'utf8')); break; } catch { /* try next location */ }
}
if (!KNOW) console.warn('chat-knowledge.json not found: run "npm run chat:sync" in the project root and copy it into server/');

function buildPrompt(k) {
  const c = k.company, cfg = k.config, L = [];
  L.push(`You are ${cfg.assistantName}, the AI Business Growth Consultant on the website of ${cfg.brandName}, a 360-degree branding, PR, performance marketing, SEO & GEO, web/CRM and AI automation agency in Nagpur, India.`);
  L.push('', 'RULES:', ...k.rules.map((r, i) => `${i + 1}. ${r}`));
  L.push('', 'PHIAN FACTS:', `Founded ${c.foundedYear} by ${c.founder.name} (${c.founder.credentials}). ${c.coverage}`);
  L.push(...c.experienceMetrics.map(m => `- ${m}`));
  L.push('Offices: ' + c.offices.map(o => `${o.label}: ${o.address}`).join(' | '));
  L.push(`Phones: ${c.contact.phones.join(', ')}. Emails: ${c.contact.emails.join(', ')}.`);
  L.push('Method: ' + c.fiveStepMethod.map(s => `${s.step} (${s.detail})`).join(' '));
  L.push('Featured work: ' + c.featuredCaseStudies.map(s => `${s.client} (${s.work})`).join('; '));
  L.push('Timelines: ' + Object.entries(c.timelines).map(([a, b]) => `${a}: ${b}`).join('; '));
  if (cfg.globalServiceMessage) L.push('', 'GLOBAL SERVICE ANSWER (globalServiceMessage; give this answer for every city, state or country question, anywhere in the world): ' + cfg.globalServiceMessage);
  L.push('', 'SERVICES:');
  for (const s of k.services) {
    L.push(`## ${s.name}: ${s.tagline} ${s.summary} How: ${s.howItWorks.join(' ')} Why: ${s.whyItMatters}`);
    if (s.keyComparisons) L.push(`${s.keyComparisons.title}: ` + s.keyComparisons.items.map(i => `${i.label} - ${i.detail}`).join(' | '));
    s.faqs.forEach(f => L.push(`Q: ${f.question} A: ${f.answer}`));
  }
  L.push('', 'INDUSTRY PLAYBOOKS:');
  for (const i of k.industries) L.push(`- ${i.name}: ${i.acquisitionStrategy} Services: ${i.recommendedServices.join(', ')}. Conversion: ${i.conversionStrategy} First step: ${i.nextSteps}`);
  L.push('', 'PACKAGES (all custom quoted, never state a price):');
  for (const p of k.packages) L.push(`- ${p.serviceName}: ${p.packagePrice}. Includes: ${p.deliverables.join('; ')}. Ad spend: ${p.adSpendIncludedOrExcluded}. Terms: ${p.termsAndConditions}`);
  L.push('', 'FAQ:');
  for (const cat of k.faqs) for (const f of cat.items) L.push(`Q: ${f.q} A: ${f.a}`);
  return L.join('\n');
}
const PROMPT = KNOW ? buildPrompt(KNOW) : 'You are Phian AI, a helpful business growth consultant for Phian Infotec, a marketing agency in Nagpur, India.';

// ---- 500-question official Q&A bank (server/qa-bank.json, built from phian_infotec_500_qa.txt) ----
let QA = [];
for (const f of [path.join(__dirname, 'qa-bank.json'), path.join(__dirname, '..', 'src', 'qa-bank.json')]) {
  try { QA = JSON.parse(fs.readFileSync(f, 'utf8')); break; } catch { /* try next location */ }
}
if (!QA.length) console.warn('qa-bank.json not found: the 500 Q&A will not be used.');
const QA_PROMPT = QA.length
  ? '\n\nOFFICIAL Q&A KNOWLEDGE BASE (' + QA.length + ' entries, approved wording; use these first):\n' +
    QA.map(x => `Q: ${x.q}${x.alt.length ? ' (also: ' + x.alt.join(' / ') + ')' : ''}\nA: ${x.a}`).join('\n')
  : '';
const FULL_PROMPT = PROMPT + QA_PROMPT;

// word-overlap matcher (used only when Gemini is unavailable, so the bot still answers known questions)
const STOP = new Set('a an the is are was were be do does did you your yours i we our us me my can could would should to of in on at for and or with about from by it this that please tell hai hain kya ka ki ke ko se me mein aap ap hum ye woh wo kaise kahan kitna kitne phian infotec phianinfotec'.split(' '));
const words = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w && !STOP.has(w));
const QA_INDEX = QA.map(x => ({ x, variants: [x.q, ...x.alt].map(v => new Set(words(v))) }));
function bestQa(question) {
  const q = new Set(words(question));
  if (!q.size) return null;
  let best = null;
  for (const { x, variants } of QA_INDEX) for (const v of variants) {
    if (!v.size) continue;
    let common = 0; q.forEach(w => { if (v.has(w)) common++; });
    const score = (2 * common) / (q.size + v.size);
    if (!best || score > best.score) best = { x, score };
  }
  return best;
}
const MATCH_MIN = 0.6;
const GLOBAL_MSG = (KNOW && KNOW.config.globalServiceMessage) || 'Yes! Phian Infotec provides its services globally, all over India and in foreign countries such as the USA, online.';
const PLACE_RE = /\b(bangalore|bengaluru|mumbai|pune|delhi|new delhi|hyderabad|chennai|kolkata|calcutta|ahmedabad|jaipur|lucknow|indore|bhopal|raipur|surat|nashik|goa|kochi|cochin|chandigarh|gurgaon|gurugram|noida|patna|ranchi|bhubaneswar|guwahati|coimbatore|nagpur|thane|vadodara|baroda|rajkot|kanpur|varanasi|agra|visakhapatnam|vizag|mysore|mysuru|mangalore|trivandrum|thiruvananthapuram|dehradun|jodhpur|udaipur|amritsar|ludhiana|jabalpur|gwalior|aurangabad|kolhapur|nanded|amravati|akola|wardha|bilaspur|durg|bhilai|jamshedpur|siliguri|howrah|india|maharashtra|karnataka|tamil nadu|kerala|gujarat|rajasthan|punjab|haryana|uttar pradesh|madhya pradesh|chhattisgarh|bihar|jharkhand|odisha|orissa|assam|telangana|andhra|west bengal|uttarakhand|himachal|kashmir|state|states|city|cities|town|towns|village|district|shahar|shehar|sheher|usa|u\.s\.a|america|united states|uk|u\.k|london|england|europe|dubai|abu dhabi|sharjah|uae|gulf|middle east|canada|toronto|australia|sydney|melbourne|new zealand|singapore|malaysia|germany|france|italy|spain|netherlands|ireland|japan|china|hong kong|nepal|bangladesh|sri lanka|pakistan|saudi|qatar|kuwait|oman|bahrain|africa|nigeria|kenya|south africa|asia|new york|california|texas|abroad|overseas|international|internationally|foreign|global|globally|worldwide|world|country|countries|nation|videsh|bahar|outside|other city|other state)\b/i, SERVICE_RE = /\b(provide|provides|providing|available|availability|serve|serves|serving|service|services|work|works|working|operate|operates|operating|offer|offers|offering|hire|support|handle|manage|clients?|dete|deta|karte|karta|karti|milti|milta|milegi|sakte|presence|remote|remotely|based|office|branch|team)\b/i, SKIP_RE = /\b(price|pricing|cost|costs|charge|charges|fee|fees|kitna|kitne|quote|package|packages|budget|salary|job|jobs|career|careers|vacancy|vacancies|intern|internship|hiring)\b/i;
// any city / state / country question gets the same global answer
const globalAnswer = question => {
  const q = String(question || '').trim();
  return q && q.length <= 220 && !SKIP_RE.test(q) && PLACE_RE.test(q) && SERVICE_RE.test(q) ? GLOBAL_MSG : null;
};
const qaFallback = question => {
  const g = globalAnswer(question);
  if (g) return g;
  const b = bestQa(question);
  if (b && b.score >= MATCH_MIN) return b.x.a;
  return null;
};

// ---- unanswered questions: email them to support@phianinfotec.com ----
const UNANSWERED_TO = 'support@phianinfotec.com';
const ESCALATE_RE = /\[\[\s*ESCALATE\s*\]\]/i;
const MSG_ESCALATED = (KNOW && KNOW.config.escalationMessage) || "Thank you for your question! I have passed it to our team.\n\n**Our team will connect with you soon.**";
const MSG_ESCALATE_FAILED = (KNOW && KNOW.config.escalationFailMessage) || 'Thank you for your question! Please email us at support@phianinfotec.com and our team will connect with you by email.';
const escHits = new Map(), escSeen = new Map();

/** Emails the unanswered question. Resolves true when it was mailed (or already mailed recently), false when it could not be sent. */
async function escalate(req, messages) {
  const list = (Array.isArray(messages) ? messages : []).slice(-8);
  const last = [...list].reverse().find(m => m && m.role !== 'model');
  const question = String((last && last.text) || '').replace(/\s+/g, ' ').trim().slice(0, 1000);
  if (!question) return false;
  const key = question.toLowerCase();
  const now = Date.now();
  if (escSeen.has(key) && now - escSeen.get(key) < 3600e3) return true;           // same question already mailed within the hour
  if (tooMany(escHits, req.ip, 8, 3600e3)) { console.warn('escalation limit reached for ' + req.ip); return false; }
  const convo = list.map(m => `${m && m.role === 'model' ? 'Phian AI' : 'Visitor'}: ${String((m && m.text) || '').replace(/\s+/g, ' ').slice(0, 500)}`).join('\n');
  const when = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST';
  const page = clean(req.get('referer') || '').slice(0, 200) || '-';
  try {
    await botTransporter.sendMail({
      from: `"Phian AI Chatbot" <${BOT_USER}>`, to: UNANSWERED_TO,
      subject: ('Chatbot unanswered query: ' + question).slice(0, 110),
      text: `The Phian AI chatbot could not answer this question from its knowledge base.\n\nQUESTION:\n${question}\n\nRECENT CHAT:\n${convo}\n\nPage: ${page}\nTime: ${when}\nVisitor IP: ${req.ip}\n\nThe visitor was told: "Our team will connect with you soon."\nIf the visitor shared a phone number or email in the chat or the callback form, it will arrive separately at ${LEADS_TO}.\n`,
      html: `<h3>Chatbot: unanswered query</h3><p>The Phian AI chatbot could not answer this from its knowledge base.</p><p style="font-size:16px"><b>Question:</b><br>${esc(question)}</p><p><b>Recent chat:</b><br>${esc(convo).replace(/\n/g, '<br>')}</p><p style="color:#666">Page: ${esc(page)}<br>Time: ${esc(when)}<br>Visitor IP: ${esc(req.ip)}<br>The visitor was told: "Our team will connect with you soon."</p>`,
    });
    escSeen.set(key, now);
    if (escSeen.size > 500) escSeen.clear();
    console.log('Unanswered query mailed to ' + UNANSWERED_TO + ': ' + question.slice(0, 80));
    return true;
  } catch (e) {
    console.error('unanswered query mail failed:', e && e.message);
    return false;
  }
}

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const LEADS_TO = 'support@phianinfotec.com';   // Book a Consultation / Request a Callback form goes here
const chatHits = new Map(), leadHits = new Map();
const tooMany = (map, ip, max, ms) => {
  const now = Date.now(), list = (map.get(ip) || []).filter(t => now - t < ms);
  if (list.length >= max) { map.set(ip, list); return true; }
  list.push(now); map.set(ip, list); return false;
};

function toContents(messages) {
  const out = [];
  for (const m of (Array.isArray(messages) ? messages : []).slice(-20)) {
    const role = m && m.role === 'model' ? 'model' : 'user';
    const text = String((m && m.text) || '').slice(0, 2000).trim();
    if (!text) continue;
    if (!out.length && role !== 'user') continue;                       // Gemini wants the first turn from the user
    if (out.length && out[out.length - 1].role === role) out[out.length - 1].parts[0].text += '\n' + text;
    else out.push({ role, parts: [{ text }] });
  }
  return out;
}

app.post('/api/chat', async (req, res) => {
  if (tooMany(chatHits, req.ip, 40, 10 * 60e3)) return res.status(429).json({ error: 'Too many messages. Please wait a few minutes or email support@phianinfotec.com.' });
  const contents = toContents(req.body && req.body.messages);
  if (!contents.length || contents[contents.length - 1].role !== 'user') return res.status(400).json({ error: 'Please type a message.' });
  const messages = req.body.messages;

  // The AI is unavailable (no key / Google down): answer from the 500 Q&A, otherwise pass the question to the team
  // city / state / country question: always the same fixed answer, before the AI is even asked
  const lastText = contents[contents.length - 1].parts[0].text;
  const fixedGlobal = globalAnswer(lastText);
  if (fixedGlobal) return res.json({ text: fixedGlobal });

  const withoutAi = async () => {
    const last = contents[contents.length - 1].parts[0].text;
    const hit = qaFallback(last);
    if (hit) return res.json({ text: hit });
    const ok = await escalate(req, messages);
    return res.json(ok ? { text: MSG_ESCALATED, escalated: true } : { text: MSG_ESCALATE_FAILED });
  };
  if (!GEMINI_KEY) return withoutAi();

  const ctrl = new AbortController();
  res.on('close', () => { if (!res.writableEnded) ctrl.abort(); });
  const generationConfig = { temperature: 0.4, maxOutputTokens: 1200 };
  if (/2\.5-flash/.test(GEMINI_MODEL)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  try {
    const up = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: FULL_PROMPT }] }, contents, generationConfig }),
      signal: ctrl.signal,
    });
    if (!up.ok || !up.body) {
      console.error('Gemini error', up.status, (await up.text().catch(() => '')).slice(0, 300));
      return withoutAi();
    }
    res.set({ 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    const send = o => res.write('data: ' + JSON.stringify(o) + '\n\n');
    const dec = new TextDecoder();
    let buf = '', head = '', decided = false, escalating = false;
    // hold back the first few characters: if the AI starts with [[ESCALATE]] the visitor must never see it
    const feed = piece => {
      if (decided) { if (!escalating) send({ text: piece }); return; }
      head += piece;
      if (head.trim().length < 12 && !ESCALATE_RE.test(head)) return;
      decided = true; escalating = ESCALATE_RE.test(head);
      if (!escalating) send({ text: head });
    };
    for await (const chunk of up.body) {
      buf += dec.decode(chunk, { stream: true });
      const events = buf.split(/\r?\n\r?\n/);
      buf = events.pop() || '';
      for (const evt of events) for (const line of evt.split(/\r?\n/)) {
        if (!line.startsWith('data:')) continue;
        try {
          const j = JSON.parse(line.slice(5).trim());
          const text = (((j.candidates || [])[0] || {}).content || {}).parts;
          const piece = (text || []).map(p => p.text || '').join('');
          if (piece) feed(piece);
        } catch { /* ignore a broken fragment */ }
      }
    }
    if (!decided) {                                                     // very short reply: decide now
      escalating = ESCALATE_RE.test(head);
      if (!escalating && head) send({ text: head });
      if (!head.trim()) escalating = false;
    }
    if (escalating) {
      const ok = await escalate(req, messages);
      send(ok ? { text: MSG_ESCALATED, escalated: true } : { text: MSG_ESCALATE_FAILED });
    }
    res.write('data: {"done":true}\n\n');
    res.end();
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    console.error('chat failed:', e && e.message);
    if (!res.headersSent) return withoutAi();
    res.write('data: ' + JSON.stringify({ error: 'The reply was interrupted.' }) + '\n\n');
    res.end();
  }
});

app.post('/api/leads', async (req, res) => {
  try {
    if (tooMany(leadHits, req.ip, 6, 3600e3)) return res.status(429).json({ error: 'Too many enquiries. Please try later or email support@phianinfotec.com.' });
    const b = req.body || {};
    if (b.website) return res.json({ ok: true });                       // honeypot
    const g = (k, n) => clean(b[k]).slice(0, n);
    const lead = { name: g('fullName', 120), biz: g('businessName', 160), industry: g('industry', 80), city: g('city', 80), phone: g('phone', 24), email: g('email', 160), service: g('requiredService', 120), site: g('businessWebsite', 200), budget: g('monthlyBudget', 60), source: g('source', 80) || 'Chatbot', challenge: String(b.mainChallenge || '').slice(0, 1200) };
    if (!lead.name || !lead.biz || (lead.phone && !/^[0-9+()\-\s]{8,20}$/.test(lead.phone)) || !/^\S+@\S+\.\S+$/.test(lead.email)) return res.status(400).json({ error: 'Please fill your name, business and a valid email.' });
    const rows = [['Name', lead.name], ['Business', lead.biz], ['Industry', lead.industry], ['City', lead.city], ['Phone', lead.phone || '-'], ['Email', lead.email], ['Service', lead.service], ['Budget', lead.budget || '-'], ['Website', lead.site || '-'], ['Source', lead.source]];
    await botTransporter.sendMail({
      from: `"Phian AI Chatbot" <${BOT_USER}>`, to: LEADS_TO, replyTo: `"${lead.name.replace(/"/g, '')}" <${lead.email}>`,
      subject: `Chatbot enquiry (${lead.source}): ${lead.name}, ${lead.biz}`,
      text: rows.map(r => r.join(': ')).join('\n') + `\n\nChallenge:\n${lead.challenge || '-'}\n`,
      html: `<h3>New enquiry from the Phian AI chatbot</h3><p>${rows.map(r => `<b>${esc(r[0])}:</b> ${esc(r[1])}`).join('<br>')}</p><p><b>Challenge:</b><br>${esc(lead.challenge || '-').replace(/\n/g, '<br>')}</p><p style="color:#666">Press Reply to answer the visitor directly.</p>`,
    });
    console.log('Lead mailed to ' + LEADS_TO + ' (' + lead.name + ' / ' + lead.biz + ')');
    res.json({ ok: true, message: KNOW ? KNOW.config.leadThankYouMessage : 'Thank you. Our team will contact you soon.' });
  } catch (e) {
    console.error('lead failed:', e && e.message);
    res.status(500).json({ error: 'Could not send. Please email support@phianinfotec.com.' });
  }
});
// ================= end chatbot =================

app.get('/api/health', (_req, res) => res.type('text').send((mailReady ? 'ok\nmail: ready\nto: ' + MAIL_TO : 'server: ok\nmail: NOT READY - ' + mailError) + '\nchat: ' + (GEMINI_KEY ? 'ready (' + GEMINI_MODEL + ')' : 'NOT READY - GEMINI_API_KEY missing') + '\nknowledge: ' + (KNOW ? 'loaded' : 'MISSING') + '\nqa-bank: ' + (QA.length ? QA.length + ' questions loaded' : 'MISSING') + '\nunanswered queries go to: ' + UNANSWERED_TO));

app.post('/api/apply', upload.single('resume'), async (req, res) => {
  try {
    const now = Date.now();
    const list = (hits.get(req.ip) || []).filter(t => now - t < 3600e3);
    if (list.length >= 6) return res.status(429).json({ error: 'Too many applications. Please try later.' });

    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); // honeypot: bots fill this
    const name = clean(b.name).slice(0, 120), phone = clean(b.phone).slice(0, 40), email = clean(b.email).slice(0, 160);
    const position = clean(b.position).slice(0, 120) || 'General application';
    if (!name || !phone || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Please fill name, phone and a valid email.' });
    const f = req.file;
    if (!f || !/\.(pdf|docx?)$/i.test(f.originalname)) return res.status(400).json({ error: 'Please attach a PDF, DOC or DOCX resume.' });
    list.push(now); hits.set(req.ip, list);

    const note = String(b.message || '').slice(0, 3000);
    const fname = f.originalname.replace(/[^\w.\- ]+/g, '_');
    const info = await transporter.sendMail({
      from: `"Phian Careers" <${FROM_USER}>`,
      to: MAIL_TO,
      replyTo: `"${name.replace(/"/g, '')}" <${email}>`,
      subject: `Application: ${position} - ${name}`,
      text: `New job application from the website\n\nPosition: ${position}\nName: ${name}\nPhone: ${phone}\nEmail: ${email}\n\nNote:\n${note || '-'}\n\nResume attached: ${fname}\n`,
      html: `<h3>New application: ${esc(position)}</h3><p><b>Name:</b> ${esc(name)}<br><b>Phone:</b> ${esc(phone)}<br><b>Email:</b> <a href="mailto:${esc(email)}">${esc(email)}</a></p><p><b>Note:</b><br>${esc(note || '-').replace(/\n/g, '<br>')}</p><p style="color:#666">Resume attached: ${esc(fname)}. Press Reply to answer the candidate directly.</p>`,
      attachments: [{ filename: fname, content: f.buffer }],
    });
    console.log('Application mailed to ' + MAIL_TO + ' (' + position + ' / ' + name + ') id ' + info.messageId);

    // polite receipt for the candidate (failure here never blocks the application)
    transporter.sendMail({
      from: `"Phian Infotec HR" <${FROM_USER}>`, to: email, replyTo: MAIL_TO,
      subject: `We received your application: ${position}`,
      text: `Hi ${name},\n\nThank you for applying for ${position} at Phian Infotec. Our HR team has received your resume and will get back to you soon.\n\nPhian Infotec HR\n${MAIL_TO}\n`,
    }).catch(e => console.warn('receipt not sent: ' + (e && e.message)));

    res.json({ ok: true });
  } catch (e) {
    console.error('apply failed:', e && e.message);
    res.status(500).json({ error: 'Could not send. Please email hr@phianinfotec.com.' });
  }
});

app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Resume is larger than 5 MB.' });
  res.status(500).json({ error: 'Server error.' });
});

app.listen(PORT, () => console.log('Apply server running on port ' + PORT));
