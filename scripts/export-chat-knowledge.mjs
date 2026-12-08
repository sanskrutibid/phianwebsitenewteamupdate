// Copies the chatbot knowledge (src/app/shared/chatbot/chat.knowledge.ts) into JSON files that the
// Node server and chat.php read to brief the AI.   Run after editing the knowledge file:  npm run chat:sync
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); } catch { ts = require(process.env.TS_PATH || 'typescript'); }

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'src/app/shared/chatbot/chat.knowledge.ts'), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
const tmp = join(tmpdir(), `phian-knowledge-${Date.now()}.mjs`);
writeFileSync(tmp, js);
const k = await import(pathToFileURL(tmp).href);

const data = {
  company: k.COMPANY_PROFILE,
  config: {
    assistantName: k.FION_CONFIG.assistantName, brandName: k.FION_CONFIG.brandName, headquarters: k.FION_CONFIG.headquarters,
    customPackagesResponse: k.FION_CONFIG.customPackagesResponse, guaranteePolicyResponse: k.FION_CONFIG.guaranteePolicyResponse,
    leadThankYouMessage: k.FION_CONFIG.leadThankYouMessage,
    globalServiceMessage: k.FION_CONFIG.globalServiceMessage, escalationMessage: k.FION_CONFIG.escalationMessage, escalationFailMessage: k.FION_CONFIG.escalationFailMessage,
  },
  services: k.SERVICE_PILLARS,
  industries: k.INDUSTRY_STRATEGIES,
  packages: k.PACKAGE_SCHEMA_SPEC,
  faqs: k.FAQ_DATABASE,
  rules: k.AI_RULES,
};
const json = JSON.stringify(data);
for (const out of ['src/chat-knowledge.json', 'server/chat-knowledge.json']) {
  mkdirSync(dirname(join(root, out)), { recursive: true });
  writeFileSync(join(root, out), json);
  console.log('written', out, (json.length / 1024).toFixed(1) + ' KB');
}
