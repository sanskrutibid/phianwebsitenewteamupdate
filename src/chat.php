<?php
// Phian AI chatbot for PHP hosting (Hostinger shared hosting, no Node). The chat window posts the conversation to /chat.php.
// 1) Put your Google Gemini key below (free key: https://aistudio.google.com/apikey)  or set the GEMINI_API_KEY environment variable.
// 2) Keep chat-knowledge.json in the same folder as this file (the build copies both).
// If this file or the key is missing the chat window still answers from its built-in knowledge.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$API_KEY = getenv('GEMINI_API_KEY') ?: 'PASTE_YOUR_GEMINI_API_KEY_HERE';
$MODEL   = getenv('GEMINI_MODEL') ?: 'gemini-2.5-flash';
// Questions the bot cannot answer are emailed here (the visitor is told "Our team will connect with you soon").
$UNANSWERED_TO = 'support@phianinfotec.com';
$FROM_MAIL     = 'support@phianinfotec.com';   // must be a mailbox on your own domain, otherwise mail lands in spam

function out($code, $arr) { http_response_code($code); echo json_encode($arr, JSON_UNESCAPED_UNICODE); exit; }

// ---------- 500 Q&A bank + word-overlap matcher (used only when Gemini is unavailable) ----------
function qa_words($t) {
  $stop = array_flip(explode(' ', 'a an the is are was were be do does did you your yours i we our us me my can could would should to of in on at for and or with about from by it this that please tell hai hain kya ka ki ke ko se me mein aap ap hum ye woh wo kaise kahan kitna kitne phian infotec phianinfotec'));
  $w = preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower((string)$t), -1, PREG_SPLIT_NO_EMPTY);
  return array_values(array_unique(array_filter($w, fn($x) => !isset($stop[$x]))));
}
function qa_best($question, $bank) {
  $q = qa_words($question); if (!$q) return null;
  $best = null;
  foreach ($bank as $x) foreach (array_merge([$x['q']], $x['alt'] ?? []) as $v) {
    $vw = qa_words($v); if (!$vw) continue;
    $score = (2 * count(array_intersect($q, $vw))) / (count($q) + count($vw));
    if (!$best || $score > $best['score']) $best = ['x' => $x, 'score' => $score];
  }
  return $best;
}
function escalate_query($contents) {
  global $UNANSWERED_TO, $FROM_MAIL;
  $last = ''; $convo = [];
  foreach (array_slice($contents, -8) as $c) {
    $t = trim(preg_replace('/\s+/', ' ', $c['parts'][0]['text']));
    $convo[] = ($c['role'] === 'model' ? 'Phian AI' : 'Visitor') . ': ' . mb_substr($t, 0, 500);
    if ($c['role'] === 'user') $last = mb_substr($t, 0, 1000);
  }
  if ($last === '') return false;
  $ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
  // same question mailed within the hour: do not mail again
  $seen = sys_get_temp_dir() . '/phian_esc_' . md5(mb_strtolower($last));
  if (is_file($seen) && (int)@file_get_contents($seen) > time() - 3600) return true;
  // at most 8 escalation mails per hour per visitor
  $rl = sys_get_temp_dir() . '/phian_escrl_' . md5($ip);
  $h = is_file($rl) ? array_filter(array_map('intval', explode(',', (string)@file_get_contents($rl))), fn($t) => $t > time() - 3600) : [];
  if (count($h) >= 8) return false;
  $page = preg_replace('/\s+/', ' ', $_SERVER['HTTP_REFERER'] ?? '-');
  $body = "The Phian AI chatbot could not answer this question from its knowledge base.\r\n\r\nQUESTION:\r\n$last\r\n\r\nRECENT CHAT:\r\n" . implode("\r\n", $convo)
        . "\r\n\r\nPage: $page\r\nTime: " . date('d M Y, H:i') . " (server time)\r\nVisitor IP: $ip\r\n\r\nThe visitor was told: \"Our team will connect with you soon.\"\r\nIf the visitor shared an email or phone number in the Book a Consultation form, it arrives separately at this same address.\r\n";
  $subject = '=?UTF-8?B?' . base64_encode(mb_substr('Chatbot unanswered query: ' . $last, 0, 110)) . '?=';
  $headers = "From: Phian AI Chatbot <$FROM_MAIL>\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8";
  $sent = @mail($UNANSWERED_TO, $subject, $body, $headers, '-f' . $FROM_MAIL) || @mail($UNANSWERED_TO, $subject, $body, $headers);
  if (!$sent) return false;
  @file_put_contents($seen, time());
  $h[] = time(); @file_put_contents($rl, implode(',', $h));
  return true;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['health'])) {
  out(200, ['ok' => true, 'key' => strpos($API_KEY, 'PASTE_') === false ? 'set' : 'MISSING', 'knowledge' => is_file(__DIR__ . '/chat-knowledge.json') ? 'found' : 'MISSING', 'curl' => function_exists('curl_init') ? 'yes' : 'NO', 'qa_bank' => is_file(__DIR__ . '/qa-bank.json') ? 'found' : 'MISSING', 'mail' => function_exists('mail') ? 'mail() available' : 'mail() disabled', 'unanswered_to' => $UNANSWERED_TO]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['error' => 'POST only']);

// 30 messages per 10 minutes per visitor
$rl = sys_get_temp_dir() . '/phian_chat_' . md5($_SERVER['REMOTE_ADDR'] ?? 'x');
$hits = is_file($rl) ? array_filter(array_map('intval', explode(',', (string)@file_get_contents($rl))), fn($t) => $t > time() - 600) : [];
if (count($hits) >= 30) out(429, ['error' => 'Too many messages. Please wait a few minutes or email support@phianinfotec.com.']);

$in = json_decode(file_get_contents('php://input'), true);
$contents = [];
foreach (array_slice(is_array($in['messages'] ?? null) ? $in['messages'] : [], -20) as $m) {
  $role = (($m['role'] ?? '') === 'model') ? 'model' : 'user';
  $text = trim(mb_substr((string)($m['text'] ?? ''), 0, 2000));
  if ($text === '') continue;
  if (!$contents && $role !== 'user') continue;
  $n = count($contents);
  if ($n && $contents[$n - 1]['role'] === $role) $contents[$n - 1]['parts'][0]['text'] .= "\n" . $text;
  else $contents[] = ['role' => $role, 'parts' => [['text' => $text]]];
}
if (!$contents || end($contents)['role'] !== 'user') out(400, ['error' => 'Please type a message.']);

// ---- system prompt from chat-knowledge.json ----
$k = json_decode((string)@file_get_contents(__DIR__ . '/chat-knowledge.json'), true);
$bank = json_decode((string)@file_get_contents(__DIR__ . '/qa-bank.json'), true);
if (!is_array($bank)) $bank = [];
$MSG_ESCALATED = $k['config']['escalationMessage'] ?? "Thank you for your question! I have passed it to our team.\n\n**Our team will connect with you soon.**";
$MSG_FAILED    = $k['config']['escalationFailMessage'] ?? 'Thank you for your question! Please email us at support@phianinfotec.com and our team will connect with you by email.';
$MSG_GLOBAL = $k['config']['globalServiceMessage'] ?? 'Yes! Phian Infotec provides its services globally, all over India and in foreign countries such as the USA, online.';
// Gemini unavailable (no key / curl / Google down): answer from the 500 Q&A, otherwise pass the question to the team
// city / state / country question: always the same fixed answer (checked before the AI and before the Q&A bank)
function global_answer($q) {
  $q = trim((string)$q);
  if ($q === '' || mb_strlen($q) > 220) return null;
  if (preg_match('/\b(price|pricing|cost|costs|charge|charges|fee|fees|kitna|kitne|quote|package|packages|budget|salary|job|jobs|career|careers|vacancy|vacancies|intern|internship|hiring)\b/iu', $q)) return null;
  if (preg_match('/\b(bangalore|bengaluru|mumbai|pune|delhi|new delhi|hyderabad|chennai|kolkata|calcutta|ahmedabad|jaipur|lucknow|indore|bhopal|raipur|surat|nashik|goa|kochi|cochin|chandigarh|gurgaon|gurugram|noida|patna|ranchi|bhubaneswar|guwahati|coimbatore|nagpur|thane|vadodara|baroda|rajkot|kanpur|varanasi|agra|visakhapatnam|vizag|mysore|mysuru|mangalore|trivandrum|thiruvananthapuram|dehradun|jodhpur|udaipur|amritsar|ludhiana|jabalpur|gwalior|aurangabad|kolhapur|nanded|amravati|akola|wardha|bilaspur|durg|bhilai|jamshedpur|siliguri|howrah|india|maharashtra|karnataka|tamil nadu|kerala|gujarat|rajasthan|punjab|haryana|uttar pradesh|madhya pradesh|chhattisgarh|bihar|jharkhand|odisha|orissa|assam|telangana|andhra|west bengal|uttarakhand|himachal|kashmir|state|states|city|cities|town|towns|village|district|shahar|shehar|sheher|usa|u\.s\.a|america|united states|uk|u\.k|london|england|europe|dubai|abu dhabi|sharjah|uae|gulf|middle east|canada|toronto|australia|sydney|melbourne|new zealand|singapore|malaysia|germany|france|italy|spain|netherlands|ireland|japan|china|hong kong|nepal|bangladesh|sri lanka|pakistan|saudi|qatar|kuwait|oman|bahrain|africa|nigeria|kenya|south africa|asia|new york|california|texas|abroad|overseas|international|internationally|foreign|global|globally|worldwide|world|country|countries|nation|videsh|bahar|outside|other city|other state)\b/iu', $q) && preg_match('/\b(provide|provides|providing|available|availability|serve|serves|serving|service|services|work|works|working|operate|operates|operating|offer|offers|offering|hire|support|handle|manage|clients?|dete|deta|karte|karta|karti|milti|milta|milegi|sakte|presence|remote|remotely|based|office|branch|team)\b/iu', $q)) return $GLOBALS['MSG_GLOBAL'];
  return null;
}
function without_ai($contents, $bank, $MSG_ESCALATED, $MSG_FAILED) {
  $last = end($contents)['parts'][0]['text'];
  $g = global_answer($last); if ($g) out(200, ['text' => $g]);
  $b = qa_best($last, $bank);
  if ($b && $b['score'] >= 0.6) out(200, ['text' => $b['x']['a']]);
  if (escalate_query($contents)) out(200, ['text' => $MSG_ESCALATED, 'escalated' => true]);
  out(200, ['text' => $MSG_FAILED]);
}
// fixed answer for any city / state / country question, even when the AI key is set
$g = global_answer(end($contents)['parts'][0]['text']); if ($g) out(200, ['text' => $g]);
if (strpos($API_KEY, 'PASTE_') !== false || !function_exists('curl_init')) without_ai($contents, $bank, $MSG_ESCALATED, $MSG_FAILED);
if ($k) {
  $c = $k['company']; $cfg = $k['config']; $L = [];
  $L[] = "You are {$cfg['assistantName']}, the AI Business Growth Consultant on the website of {$cfg['brandName']}, a 360-degree branding, PR, performance marketing, SEO & GEO, web/CRM and AI automation agency in Nagpur, India.";
  $L[] = ''; $L[] = 'RULES:';
  foreach ($k['rules'] as $i => $r) $L[] = ($i + 1) . '. ' . $r;
  $L[] = ''; $L[] = 'PHIAN FACTS:';
  $L[] = "Founded {$c['foundedYear']} by {$c['founder']['name']} ({$c['founder']['credentials']}). {$c['coverage']}";
  foreach ($c['experienceMetrics'] as $m) $L[] = '- ' . $m;
  $L[] = 'Offices: ' . implode(' | ', array_map(fn($o) => $o['label'] . ': ' . $o['address'], $c['offices']));
  $L[] = 'Phones: ' . implode(', ', $c['contact']['phones']) . '. Emails: ' . implode(', ', $c['contact']['emails']) . '.';
  $L[] = 'Method: ' . implode(' ', array_map(fn($s) => $s['step'] . ' (' . $s['detail'] . ')', $c['fiveStepMethod']));
  $L[] = 'Featured work: ' . implode('; ', array_map(fn($s) => $s['client'] . ' (' . $s['work'] . ')', $c['featuredCaseStudies']));
  $L[] = 'Timelines: ' . implode('; ', array_map(fn($a, $b) => "$a: $b", array_keys($c['timelines']), array_values($c['timelines'])));
  if (!empty($cfg['globalServiceMessage'])) { $L[] = ''; $L[] = 'GLOBAL SERVICE ANSWER (globalServiceMessage; give this answer for every city, state or country question, anywhere in the world): ' . $cfg['globalServiceMessage']; }
  $L[] = ''; $L[] = 'SERVICES:';
  foreach ($k['services'] as $s) {
    $L[] = "## {$s['name']}: {$s['tagline']} {$s['summary']} How: " . implode(' ', $s['howItWorks']) . " Why: {$s['whyItMatters']}";
    if (!empty($s['keyComparisons'])) $L[] = $s['keyComparisons']['title'] . ': ' . implode(' | ', array_map(fn($i) => $i['label'] . ' - ' . $i['detail'], $s['keyComparisons']['items']));
    foreach ($s['faqs'] as $f) $L[] = "Q: {$f['question']} A: {$f['answer']}";
  }
  $L[] = ''; $L[] = 'INDUSTRY PLAYBOOKS:';
  foreach ($k['industries'] as $i) $L[] = "- {$i['name']}: {$i['acquisitionStrategy']} Services: " . implode(', ', $i['recommendedServices']) . ". Conversion: {$i['conversionStrategy']} First step: {$i['nextSteps']}";
  $L[] = ''; $L[] = 'PACKAGES (all custom quoted, never state a price):';
  foreach ($k['packages'] as $p) $L[] = "- {$p['serviceName']}: {$p['packagePrice']}. Includes: " . implode('; ', $p['deliverables']) . ". Ad spend: {$p['adSpendIncludedOrExcluded']}. Terms: {$p['termsAndConditions']}";
  $L[] = ''; $L[] = 'FAQ:';
  foreach ($k['faqs'] as $cat) foreach ($cat['items'] as $f) $L[] = "Q: {$f['q']} A: {$f['a']}";
  if ($bank) {
    $L[] = ''; $L[] = 'OFFICIAL Q&A KNOWLEDGE BASE (' . count($bank) . ' entries, approved wording; use these first):';
    foreach ($bank as $x) $L[] = 'Q: ' . $x['q'] . (!empty($x['alt']) ? ' (also: ' . implode(' / ', $x['alt']) . ')' : '') . "\nA: " . $x['a'];
  }
  $prompt = implode("\n", $L);
} else {
  $prompt = 'You are Phian AI, a helpful business growth consultant for Phian Infotec, a marketing agency in Nagpur, India. Never promise fixed leads, sales or rankings.';
}

$gen = ['temperature' => 0.4, 'maxOutputTokens' => 1200];
if (strpos($MODEL, '2.5-flash') !== false) $gen['thinkingConfig'] = ['thinkingBudget' => 0];
$body = json_encode(['systemInstruction' => ['parts' => [['text' => $prompt]]], 'contents' => $contents, 'generationConfig' => $gen], JSON_UNESCAPED_UNICODE);

$ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($MODEL) . ':generateContent');
curl_setopt_array($ch, [
  CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 40, CURLOPT_CONNECTTIMEOUT => 10,
  CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-goog-api-key: ' . $API_KEY],
]);
$res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
if ($res === false || $code !== 200) without_ai($contents, $bank, $MSG_ESCALATED, $MSG_FAILED);

$j = json_decode($res, true); $text = '';
foreach (($j['candidates'][0]['content']['parts'] ?? []) as $p) $text .= $p['text'] ?? '';
$text = trim($text);
if ($text === '') without_ai($contents, $bank, $MSG_ESCALATED, $MSG_FAILED);
if (preg_match('/\[\[\s*ESCALATE\s*\]\]/i', $text)) {
  // the AI has no answer: email the question to the team and tell the visitor they will be contacted
  $hits[] = time(); @file_put_contents($rl, implode(',', $hits));
  if (escalate_query($contents)) out(200, ['text' => $MSG_ESCALATED, 'escalated' => true]);
  out(200, ['text' => $MSG_FAILED]);
}

$hits[] = time(); @file_put_contents($rl, implode(',', $hits));
out(200, ['text' => $text]);
