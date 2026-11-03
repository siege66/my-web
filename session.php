<?php
declare(strict_types=1);

const SESSION_DURATION = 43200;

function start_app_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    ini_set('session.gc_maxlifetime', (string) SESSION_DURATION);
    session_name('jikiko_session');
    session_set_cookie_params([
        'lifetime' => SESSION_DURATION,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    if (isset($_SESSION['expires_at']) && time() >= (int) $_SESSION['expires_at']) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
}

function is_app_user_authenticated(): bool
{
    return isset($_SESSION['user_id'], $_SESSION['expires_at'])
        && time() < (int) $_SESSION['expires_at'];
}
