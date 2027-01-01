<?php
/**
 * Emails the contact form to the site owner.
 *
 * Only for hosting that runs PHP. GitHub Pages does not.
 * To switch it on, set contactEndpoint to "php/contact.php" in js/config.js.
 */
declare(strict_types=1);

const OWNER_EMAIL = 'adityarajgupta0807@gmail.com';
const SECONDS_BETWEEN_MESSAGES = 30;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body);
    exit;
}

function field(string $name, int $max): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) ? mb_substr(trim($value), 0, $max) : '';
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    reply(405, ['error' => 'Use the contact form.']);
}

// Hidden field that people never see. Bots fill it in.
if (field('website', 200) !== '') {
    reply(200, ['ok' => true]);
}

// Names go into the subject line, so line breaks are removed.
$name = preg_replace('/[\r\n]+/', ' ', field('name', 80));
$email = filter_var(field('email', 120), FILTER_VALIDATE_EMAIL);
$message = field('message', 1500);

if ($name === '' || $email === false || $message === '') {
    reply(422, ['error' => 'Name, a valid email and a message are needed.']);
}

session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict']);
if (time() - ($_SESSION['last_message'] ?? 0) < SECONDS_BETWEEN_MESSAGES) {
    reply(429, ['error' => 'Wait a little before sending again.']);
}

$host = preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['SERVER_NAME'] ?? 'localhost');
$sent = mail(
    OWNER_EMAIL,
    mb_encode_mimeheader("Portfolio message from $name", 'UTF-8'),
    "From: $name <$email>\n\n$message\n",
    [
        'From' => "portfolio@$host",
        'Reply-To' => $email,
        'Content-Type' => 'text/plain; charset=utf-8',
    ]
);

if (!$sent) {
    reply(500, ['error' => 'The server could not send the email.']);
}

$_SESSION['last_message'] = time();
reply(200, ['ok' => true]);
