<?php
// Chatbot "Book a Consultation / Request a Callback" form for PHP hosting. The chat window posts JSON to /lead.php.
// Emails the full enquiry to support@phianinfotec.com (same approach as enquiry.php).
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$TO_EMAIL  = 'support@phianinfotec.com';   // Book a Consultation / Request a Callback form goes here
$FROM_MAIL = 'support@phianinfotec.com';   // must be a mailbox on your own domain, otherwise mail lands in spam

function out($code, $arr) { http_response_code($code); echo json_encode($arr, JSON_UNESCAPED_UNICODE); exit; }
function clean($s, $max) { return mb_substr(trim(preg_replace('/\s+/', ' ', (string)$s)), 0, $max); }

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['health'])) out(200, ['ok' => true, 'mail' => function_exists('mail') ? 'mail() available' : 'mail() disabled']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['error' => 'POST only']);

$b = json_decode(file_get_contents('php://input'), true);
if (!is_array($b)) out(400, ['error' => 'Invalid request.']);
if (!empty($b['website'])) out(200, ['ok' => true]);   // honeypot

// 8 enquiries per hour per visitor
$rl = sys_get_temp_dir() . '/phian_lead_' . md5($_SERVER['REMOTE_ADDR'] ?? 'x');
$hits = is_file($rl) ? array_filter(array_map('intval', explode(',', (string)@file_get_contents($rl))), fn($t) => $t > time() - 3600) : [];
if (count($hits) >= 8) out(429, ['error' => 'Too many enquiries. Please try later or email support@phianinfotec.com.']);

$name = clean($b['fullName'] ?? '', 120); $biz = clean($b['businessName'] ?? '', 160);
$industry = clean($b['industry'] ?? '', 80); $city = clean($b['city'] ?? '', 80);
$phone = clean($b['phone'] ?? '', 24); $email = clean($b['email'] ?? '', 160);
$service = clean($b['requiredService'] ?? '', 120); $site = clean($b['businessWebsite'] ?? '', 200);
$budget = clean($b['monthlyBudget'] ?? '', 60); $source = clean($b['source'] ?? 'Chatbot', 80);
$challenge = mb_substr(trim((string)($b['mainChallenge'] ?? '')), 0, 1200);

if ($name === '' || $biz === '' || ($phone !== '' && !preg_match('/^[0-9+()\-\s]{8,20}$/', $phone)) || !filter_var($email, FILTER_VALIDATE_EMAIL))
  out(400, ['error' => 'Please fill your name, business and a valid email.']);

$text = "New enquiry from the Phian AI chatbot ($source)\r\n\r\nName: $name\r\nBusiness: $biz\r\nIndustry: $industry\r\nCity: $city\r\nPhone: " . ($phone ?: '-') . "\r\nEmail: $email\r\nService: $service\r\nBudget: " . ($budget ?: '-') . "\r\nWebsite: " . ($site ?: '-') . "\r\n\r\nChallenge:\r\n" . ($challenge ?: '-') . "\r\n\r\nIP: " . ($_SERVER['REMOTE_ADDR'] ?? '-') . "\r\nTime: " . date('d M Y, H:i') . " (server time)\r\n";
$safeEmail = str_replace(["\r", "\n"], '', $email);
$headers = "From: Phian AI Chatbot <$FROM_MAIL>\r\nReply-To: $safeEmail\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8";
$subject = '=?UTF-8?B?' . base64_encode("Chatbot enquiry: $name, $biz") . '?=';

$sent = @mail($TO_EMAIL, $subject, $text, $headers, '-f' . $FROM_MAIL) || @mail($TO_EMAIL, $subject, $text, $headers);
if (!$sent) out(500, ['error' => 'Could not send. Please email support@phianinfotec.com.']);

$hits[] = time(); @file_put_contents($rl, implode(',', $hits));
out(200, ['ok' => true, 'message' => 'Thank you for connecting with Phian Infotec. Your business requirements have been received. Our team can review your enquiry and contact you through the details you provided.']);
