import {
  Component, ElementRef, HostListener, OnDestroy, PLATFORM_ID, ViewChild, ViewEncapsulation, computed, effect, inject, signal,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { PenguinMascotComponent } from './penguin-mascot.component';
import { ChatService } from './chat.service';
import {
  ChatMessage, EMPTY_LEAD, LeadErrors, LeadFormInput, extractContextSignals, validateLeadForm,
} from './chat.utils';
import { FION_CONFIG, INDUSTRY_STRATEGIES, SERVICE_PILLARS } from './chat.knowledge';

interface Seg { t: string; b: boolean }
interface Block { k: 'p' | 'h' | 'li' | 'num' | 'hr' | 'gap'; segs: Seg[]; n?: string }

@Component({
  selector: 'app-phian-chatbot',
  standalone: true,
  imports: [PenguinMascotComponent, NgTemplateOutlet],
  templateUrl: './phian-chatbot.component.html',
  styleUrl: './phian-chatbot.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class PhianChatbotComponent implements OnDestroy {
  private chat = inject(ChatService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly cfg = FION_CONFIG;
  readonly industries = INDUSTRY_STRATEGIES.map(i => i.name);
  readonly services = SERVICE_PILLARS.map(s => s.name);

  open = signal(false);
  nudge = signal(false);
  messages = signal<ChatMessage[]>([]);
  input = signal('');
  streaming = signal(false);
  copiedId = signal<string | null>(null);
  lastFailed = signal<ChatMessage[] | null>(null);
  /** The question Phian AI could not answer (it was emailed to the team); pre-fills the callback form so the team can reach the visitor. */
  pendingQuestion = signal('');

  showLead = signal(false);
  leadLabel = signal('');
  lead = signal<LeadFormInput>({ ...EMPTY_LEAD });
  leadErrors = signal<LeadErrors>({});
  leadBusy = signal(false);
  leadServerError = signal<string | null>(null);
  leadDone = signal<string | null>(null);

  context = computed(() => {
    const c = extractContextSignals(this.messages());
    return [c.detectedIndustry, c.detectedCity, c.detectedGoal].filter(Boolean).join(' · ');
  });

  @ViewChild('scroller') scroller?: ElementRef<HTMLElement>;
  @ViewChild('field') field?: ElementRef<HTMLInputElement>;

  private cache = new Map<string, Block[]>();
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    effect(() => {
      if (!this.isBrowser) return;
      document.body.classList.toggle('pc-open', this.open());
    });
    if (this.isBrowser) {
      this.timers.push(setTimeout(() => {
        let seen = false;
        try { seen = !!sessionStorage.getItem('pc-nudged'); } catch { /* storage blocked */ }
        if (!this.open() && !seen) {
          this.nudge.set(true);
          try { sessionStorage.setItem('pc-nudged', '1'); } catch { /* storage blocked */ }
          this.timers.push(setTimeout(() => this.nudge.set(false), 12000));
        }
      }, 9000));
    }
  }

  ngOnDestroy(): void {
    this.timers.forEach(clearTimeout);
    if (this.isBrowser) document.body.classList.remove('pc-open');
  }

  @HostListener('document:keydown.escape')
  onEsc(): void { if (this.open()) this.toggle(false); }

  toggle(force?: boolean): void {
    const next = force ?? !this.open();
    this.open.set(next);
    this.nudge.set(false);
    if (next) {
      this.pinLast();
      // focus only on desktop: on phones it would pop the keyboard open straight away
      if (this.isBrowser && window.matchMedia('(min-width: 641px)').matches) setTimeout(() => this.field?.nativeElement.focus(), 120);
    }
  }

  /* ---------------- chat ---------------- */
  onInput(e: Event): void { this.input.set((e.target as HTMLInputElement).value); }

  submit(e: Event): void { e.preventDefault(); void this.send(this.input()); }

  async send(raw: string): Promise<void> {
    const text = raw.trim();
    if (!text || this.streaming()) return;
    if (text === 'Talk to Our Team') { this.openLead('Consultation Request'); return; }
    this.showLead.set(false);
    const user: ChatMessage = { id: `u${Date.now()}`, role: 'user', text, createdAt: Date.now() };
    const history = [...this.messages().filter(m => !m.isError), user];
    this.messages.set(history);
    this.input.set('');
    this.pinLast();
    await this.stream(history);
  }

  private async stream(history: ChatMessage[]): Promise<void> {
    this.streaming.set(true);
    this.lastFailed.set(null);
    const id = `m${Date.now()}`;
    this.messages.update(m => [...m, { id, role: 'model', text: '', createdAt: Date.now() }]);
    let acc = '';
    try {
      const asked = [...history].reverse().find(m => m.role === 'user')?.text || '';
      await this.chat.ask(history, piece => { acc += piece; this.setText(id, acc, false); }, () => this.pendingQuestion.set(asked));
      if (!acc.trim()) throw new Error('Phian AI returned an empty response. Please retry.');
    } catch (err) {
      this.setText(id, err instanceof Error && err.message ? err.message : 'Temporary connection issue. Please retry.', true);
      this.lastFailed.set(history);
    } finally {
      this.streaming.set(false);
    }
  }

  private setText(id: string, text: string, isError: boolean): void {
    this.messages.update(list => list.map(m => (m.id === id ? { ...m, text, isError } : m)));
  }

  retry(): void {
    const h = this.lastFailed();
    if (!h || this.streaming()) return;
    this.messages.set(h);
    void this.stream(h);
  }

  async copy(m: ChatMessage): Promise<void> {
    try {
      await navigator.clipboard.writeText(m.text);
      this.copiedId.set(m.id);
      this.timers.push(setTimeout(() => this.copiedId.set(null), 1800));
    } catch { /* clipboard blocked: ignore */ }
  }

  clear(): void {
    if (this.streaming()) return;
    this.messages.set([]);
    this.showLead.set(false);
    this.lastFailed.set(null);
    this.pendingQuestion.set('');
  }

  /** Keeps the visitor's latest question at the top of the window; the answer appears right under it and the view never jumps to the bottom. */
  private pinLast(): void { this.pinTo('.pc-row-user', true); }
  private scrollToLead(): void { this.pinTo('.pc-lead', false); }
  private pinTo(selector: string, last: boolean): void {
    if (!this.isBrowser) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const box = this.scroller?.nativeElement;
      if (!box) return;
      const found = box.querySelectorAll<HTMLElement>(selector);
      const el = last ? found[found.length - 1] : found[0];
      if (!el) return;
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
      box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }));
  }

  /* ---------------- consultation form ---------------- */
  openLead(label: string): void {
    const c = extractContextSignals(this.messages());
    const goal = SERVICE_PILLARS.find(s => s.shortTitle === c.detectedGoal)?.name || '';
    this.lead.update(l => ({
      ...l,
      industry: l.industry || (this.industries.includes(c.detectedIndustry) ? c.detectedIndustry : ''),
      city: l.city || c.detectedCity,
      requiredService: l.requiredService || goal,
    }));
    const pending = this.pendingQuestion();
    if (pending) {
      this.lead.update(l => ({ ...l, mainChallenge: l.mainChallenge || `My question: ${pending}` }));
      label = `${label} (Unanswered question)`;
    }
    this.leadLabel.set(label);
    this.leadServerError.set(null);
    this.showLead.set(true);
    this.scrollToLead();
  }

  setField(k: keyof LeadFormInput, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.lead.update(l => ({ ...l, [k]: v }));
    if (this.leadErrors()[k]) this.leadErrors.update(er => { const n = { ...er }; delete n[k]; return n; });
  }

  async submitLead(e: Event): Promise<void> {
    e.preventDefault();
    this.leadServerError.set(null);
    const v = validateLeadForm(this.lead());
    if (!v.valid) { this.leadErrors.set(v.errors); return; }
    this.leadBusy.set(true);
    try {
      const msg = await this.chat.submitLead(v.sanitized, this.leadLabel() || 'Chatbot');
      this.leadDone.set(msg || FION_CONFIG.leadThankYouMessage);
      this.pendingQuestion.set('');
      this.lead.set({ ...EMPTY_LEAD });
      this.leadErrors.set({});
    } catch (err) {
      this.leadServerError.set(err instanceof Error ? err.message : 'Could not send. Please try again.');
    } finally {
      this.leadBusy.set(false);
      this.scrollToLead();
    }
  }

  closeLead(): void { this.showLead.set(false); this.leadDone.set(null); }

  /* ---------------- tiny markdown renderer (no innerHTML, so it is safe) ---------------- */
  blocksOf(text: string): Block[] {
    const hit = this.cache.get(text);
    if (hit) return hit;
    const inline = (s: string): Seg[] =>
      s.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map(p => (p.startsWith('**') && p.endsWith('**') && p.length > 4 ? { t: p.slice(2, -2), b: true } : { t: p, b: false }));
    const out: Block[] = [];
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (!line) { out.push({ k: 'gap', segs: [] }); continue; }
      if (line === '---' || line === '***') { out.push({ k: 'hr', segs: [] }); continue; }
      if (/^#{2,3}\s+/.test(line)) { out.push({ k: 'h', segs: [{ t: line.replace(/^#{2,3}\s+/, ''), b: true }] }); continue; }
      if (/^([-•*])\s+/.test(line)) { out.push({ k: 'li', segs: inline(line.replace(/^([-•*])\s+/, '')) }); continue; }
      const num = line.match(/^(\d+\.)\s+(.*)$/);
      if (num) { out.push({ k: 'num', n: num[1], segs: inline(num[2]) }); continue; }
      out.push({ k: 'p', segs: inline(line) });
    }
    if (this.cache.size > 300) this.cache.clear();
    this.cache.set(text, out);
    return out;
  }
}
