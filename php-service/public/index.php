<?php

header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'];
$requestUri = $_SERVER['REQUEST_URI'];

// Only handle POST /api/applications (no routing, one file)
if ($method === 'POST' && $requestUri === '/api/applications') {
    $body = json_decode(file_get_contents('php://input'), true);

    if (!is_array($body)) {
        http_response_code(400);
        echo json_encode(['error' => 'invalid JSON body']);
        exit;
    }

    // Validate vacancy_id
    if (!isset($body['vacancy_id']) || !is_numeric($body['vacancy_id']) || (int)$body['vacancy_id'] <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'vacancy_id must be a positive integer']);
        exit;
    }

    // Validate name
    if (!isset($body['name']) || !is_string($body['name']) || trim($body['name']) === '' || strlen($body['name']) > 200) {
        http_response_code(400);
        echo json_encode(['error' => 'name must be non-empty string up to 200 characters']);
        exit;
    }

    // Validate email
    if (!isset($body['email']) || !is_string($body['email']) || trim($body['email']) === '') {
        http_response_code(400);
        echo json_encode(['error' => 'email must be non-empty']);
        exit;
    }

    if (strpos($body['email'], '@') === false) {
        http_response_code(400);
        echo json_encode(['error' => 'email must contain @']);
        exit;
    }

    // cover_letter is optional
    $coverLetter = isset($body['cover_letter']) ? (string)$body['cover_letter'] : '';

    // Database connection
    $dbHost = getenv('DATABASE_URL');
    if ($dbHost) {
        $dsn = 'pgsql:host=' . parse_url($dbHost, PHP_URL_HOST) .
               ';port=' . (parse_url($dbHost, PHP_URL_PORT) ?: 5432) .
               ';dbname=' . parse_url($dbHost, PHP_URL_PATH);
        // Strip leading /
        $dsn = str_replace('/dbname=', 'dbname=', $dsn);
    } else {
        $dsn = 'pgsql:host=db;dbname=job-crawler;port=5432';
    }
    $dbUser = getenv('POSTGRES_USER') ?: 'job-crawler';
    $dbPass = getenv('POSTGRES_PASSWORD') ?: 'job-crawler';

    try {
        $pdo = new PDO($dsn, $dbUser, $dbPass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'database connection failed']);
        exit;
    }

    $stmt = $pdo->prepare(
        'INSERT INTO applications (vacancy_id, name, email, cover_letter, created_at) VALUES ($1, $2, $3, $4, now())'
    );
    $stmt->execute([
        (int)$body['vacancy_id'],
        trim($body['name']),
        trim($body['email']),
        $coverLetter,
    ]);

    http_response_code(200);
    echo json_encode(['status' => 'created', 'vacancy_id' => (int)$body['vacancy_id']]);
} else {
    // For any other path or method, return 404/405
    if ($requestUri === '/api/applications' && $method === 'GET') {
        http_response_code(405);
        echo json_encode(['error' => 'method not allowed']);
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'not found']);
    }
}
