import { Injectable } from '@angular/core';
import { ChatMessage, LeadFormInput, globalServiceAnswer, localAnswer } from './chat.utils';

/** Where the chatbot talks to. Node server first (streams), then PHP (shared hosting), then offline answers. */
export const CHAT_ENDPOINT = '/api/chat';
export const CHAT_PHP_ENDPOINT = '/chat.php';
export const LEAD_ENDPOINT = '/api/leads';
export const LEAD_PHP_ENDPOINT = '/lead.php';

class RateLimited extends Error {}

@Injectable({ providedIn: 'root' })
export class ChatService {
  /** Streams the reply into onText (called with each new piece). Never throws except when rate limited. */
  async ask(history: ChatMessage[], onText: (piece: string) => void, onEscalate: () => void = () => undefined): Promise<void> {
    // city / state / country questions always get the same fixed answer, instantly (no AI, no wording changes)
    const lastQ = [...history].reverse().find(m => m.role === 'user')?.text || '';
    const fixed = globalServiceAnswer(lastQ);
    if (fixed) { await this.typeOut(fixed, onText); return; }
    const body = JSON.stringify({
      messages: history.filter(m => !m.isError && m.text.trim()).slice(-20).map(m => ({ role: m.role, text: m.text })),
    });
    for (const attempt of [() => this.viaNode(body, onText, onEscalate), () => this.viaPhp(body, onText, onEscalate)]) {
      try { if (await attempt()) return; } catch (e) { if (e instanceof RateLimited) throw e; }
    }
    // AI server unreachable: answer from the built-in knowledge so the visitor is never stuck
    const last = [...history].reverse().find(m => m.role === 'user')?.text || '';
    await this.typeOut(localAnswer(last), onText);
  }

  private async viaNode(body: string, onText: (p: string) => void, onEscalate: () => void): Promise<boolean> {
    const res = await fetch(CHAT_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    if (res.status === 429) throw new RateLimited(await this.errMsg(res, 'Too many messages. Please wait a minute.'));
    if (!res.ok) return false;
    const type = res.headers.get('content-type') || '';
    if (type.includes('application/json')) {
      const j = await res.json().catch(() => ({}));
      if (j.text) { onText(j.text); if (j.escalated) onEscalate(); return true; }
      return false;
    }
    const reader = res.body?.getReader();
    if (!reader) return false;
    const dec = new TextDecoder();
    let buf = '', got = false;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const events = buf.split('\n\n');
      buf = events.pop() ?? '';
      for (const evt of events) for (const line of evt.split('\n')) {
        if (!line.startsWith('data: ')) continue;
        let p: { text?: string; error?: string; escalated?: boolean };
        try { p = JSON.parse(line.slice(6)); } catch { continue; }
        if (p.error) { if (got) return true; return false; }
        if (p.text) { got = true; onText(p.text); if (p.escalated) onEscalate(); }
      }
    }
    return got;
  }

  private async viaPhp(body: string, onText: (p: string) => void, onEscalate: () => void): Promise<boolean> {
    const res = await fetch(CHAT_PHP_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    if (res.status === 429) throw new RateLimited(await this.errMsg(res, 'Too many messages. Please wait a minute.'));
    if (!res.ok) return false;
    const j = await res.json().catch(() => null);
    if (!j || !j.text) return false;
    await this.typeOut(j.text, onText);
    if (j.escalated) onEscalate();
    return true;
  }

  private async errMsg(res: Response, fallback: string): Promise<string> {
    const j = await res.json().catch(() => ({}));
    return j.error || fallback;
  }

  /** Small typing effect for answers that arrive in one piece. */
  private async typeOut(text: string, onText: (p: string) => void): Promise<void> {
    const parts = text.match(/\S+\s*/g) || [text];
    for (let i = 0; i < parts.length; i += 3) {
      onText(parts.slice(i, i + 3).join(''));
      await new Promise(r => setTimeout(r, 22));
    }
  }

  /** Sends the consultation form. Resolves with the thank-you text, throws with a readable message. */
  async submitLead(lead: LeadFormInput, source: string): Promise<string> {
    const payload = JSON.stringify({ ...lead, source });
    let lastError = '';
    for (const url of [LEAD_ENDPOINT, LEAD_PHP_ENDPOINT]) {
      try {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload });
        const j = await res.json().catch(() => null);
        if (res.ok && j && j.ok) return j.message || '';
        if (j && j.error && res.status !== 404) lastError = j.error;
      } catch { /* try the next endpoint */ }
    }
    throw new Error(lastError || 'We could not send your enquiry right now. Please email us at support@phianinfotec.com.');
  }
}
