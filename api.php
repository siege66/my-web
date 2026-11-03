<?php
declare(strict_types=1);

require __DIR__ . '/database.php';
require __DIR__ . '/session.php';
start_app_session();

header('Content-Type: application/json; charset=utf-8');

function respond(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, ['error' => 'Method not allowed']);
}

$action = $_GET['action'] ?? '';
if (!in_array($action, ['signup', 'login'], true)) {
    respond(404, ['error' => 'Not found']);
}

$payload = json_decode(file_get_contents('php://input'), true);
$username = is_array($payload) && is_string($payload['username'] ?? null)
    ? trim($payload['username'])
    : '';
$password = is_array($payload) && is_string($payload['password'] ?? null)
    ? $payload['password']
    : '';

if ($username === '' || $password === '') {
    respond(400, ['error' => 'Username and password are required']);
}
if (preg_match('/\A.{1,100}\z/us', $username) !== 1) {
    respond(400, ['error' => 'Username is too long']);
}

try {
    $db = get_database();

    if ($action === 'signup') {
        $statement = $db->prepare(
            'INSERT INTO users (username, password_hash) VALUES (:username, :password_hash)'
        );
        $statement->execute([
            'username' => $username,
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        ]);
        respond(201, ['message' => 'Account created!']);
    }

    $statement = $db->prepare(
        'SELECT id, password_hash FROM users WHERE username = :username LIMIT 1'
    );
    $statement->execute(['username' => $username]);
    $user = $statement->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        respond(401, ['error' => 'Invalid credentials']);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['expires_at'] = time() + SESSION_DURATION;
    respond(200, ['message' => 'Login successful']);
} catch (PDOException $error) {
    if ($action === 'signup' && $error->getCode() === '23000') {
        respond(409, ['error' => 'Username already taken']);
    }

    error_log('JI_KI_KO database error: ' . $error->getMessage());
    respond(500, ['error' => 'A server error occurred. Check the XAMPP database configuration.']);
}
