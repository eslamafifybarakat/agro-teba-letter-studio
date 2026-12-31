<?php
/**
 * Second way to the free translation service (MyMemory).
 * The browser asks the service itself first; phones share addresses whose daily
 * allowance may be used up, and then the page asks here. Nothing is stored but
 * a counter per visitor. Answers only this site's own pages.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const LANGUAGES = ['ar', 'en', 'zh-CN', 'ru', 'ja', 'hi'];
const DAILY_LIMIT = 400;

function stop(int $status): never
{
    http_response_code($status);
    exit(json_encode(['responseStatus' => $status]));
}

function withinLimit(string $ip): bool
{
    $file = @fopen(sys_get_temp_dir() . '/agroteba-translate-' . hash('sha256', $ip), 'c+');
    if (!$file) return true;
    flock($file, LOCK_EX);
    [$day, $count] = explode(' ', stream_get_contents($file) . ' 0') + ['', '0'];
    $count = $day === date('Ymd') ? (int) $count + 1 : 1;
    ftruncate($file, 0);
    rewind($file);
    fwrite($file, date('Ymd') . ' ' . $count);
    fclose($file);
    return $count <= DAILY_LIMIT;
}

$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || $origin !== 'letter.agrotebaint.com') stop(403);

$text = is_string($_POST['q'] ?? null) ? $_POST['q'] : '';
$pair = is_string($_POST['langpair'] ?? null) ? explode('|', $_POST['langpair']) : [];
if (trim($text) === '' || strlen($text) > 500 || count($pair) !== 2 || array_diff($pair, LANGUAGES)) stop(400);
if (!withinLimit($_SERVER['REMOTE_ADDR'] ?? '')) stop(429);

$curl = curl_init('https://api.mymemory.translated.net/get');
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 4,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_POSTFIELDS => http_build_query(['q' => $text, 'langpair' => implode('|', $pair), 'de' => 'info@agrotebaint.com']),
]);
$answer = json_decode((string) curl_exec($curl), true);
if (!is_array($answer)) stop(502);
echo json_encode([
    'responseStatus' => (int) ($answer['responseStatus'] ?? 502),
    'quotaFinished' => (bool) ($answer['quotaFinished'] ?? false),
    'responseData' => ['translatedText' => $answer['responseData']['translatedText'] ?? null],
], JSON_UNESCAPED_UNICODE);
