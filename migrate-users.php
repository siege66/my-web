<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/database.php';

$sqlitePath = __DIR__ . '/server/users.db';
if (!is_file($sqlitePath)) {
    fwrite(STDERR, "SQLite user database not found: {$sqlitePath}\n");
    exit(1);
}

try {
    $source = new PDO('sqlite:' . $sqlitePath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $target = get_database();
    $users = $source->query('SELECT id, username, password FROM users')->fetchAll();
    $insert = $target->prepare(
        'INSERT INTO users (id, username, password_hash) VALUES (:id, :username, :password_hash)'
    );
    $migrated = 0;
    $skipped = 0;

    $target->beginTransaction();
    foreach ($users as $user) {
        try {
            $insert->execute([
                'id' => $user['id'],
                'username' => $user['username'],
                'password_hash' => $user['password'],
            ]);
            $migrated++;
        } catch (PDOException $error) {
            if ($error->getCode() !== '23000') {
                throw $error;
            }
            $skipped++;
        }
    }
    $target->commit();
    echo "Migration complete. Migrated: {$migrated}; skipped existing/conflicting accounts: {$skipped}.\n";
} catch (Throwable $error) {
    if (isset($target) && $target instanceof PDO && $target->inTransaction()) {
        $target->rollBack();
    }
    fwrite(STDERR, "Migration failed: {$error->getMessage()}\n");
    exit(1);
}
