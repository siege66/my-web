<?php
declare(strict_types=1);

require __DIR__ . '/session.php';
start_app_session();

$pages = [
    'index' => 'index.html',
    'about' => 'about.html',
    'services' => 'services.html',
    'contact' => 'contact.html',
];
$page = $_GET['page'] ?? 'index';

if (!is_string($page) || !isset($pages[$page])) {
    http_response_code(404);
    echo 'Page not found';
    exit;
}

if (!is_app_user_authenticated()) {
    header('Location: login.html');
    exit;
}

readfile(__DIR__ . '/' . $pages[$page]);
