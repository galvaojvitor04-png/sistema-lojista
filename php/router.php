<?php
/**
 * router.php - Servidor e API Back-end em PHP para o LojistaPRO
 *
 * Uso com servidor embutido do PHP 8+:
 *   php -S 127.0.0.1:3000 -t public php/router.php
 */

declare(strict_types=1);

$baseDir = dirname(__DIR__);
$publicDir = $baseDir . DIRECTORY_SEPARATOR . 'public';
$dataDir = $baseDir . DIRECTORY_SEPARATOR . 'data';
$dbFile = $dataDir . DIRECTORY_SEPARATOR . 'database.json';
$csharpBridge = $baseDir . DIRECTORY_SEPARATOR . 'csharp' . DIRECTORY_SEPARATOR . 'LojistaPRO.Bridge.exe';

if (!is_dir($dataDir)) {
    mkdir($dataDir, 0777, true);
}

// Headers CORS padrão
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = $_SERVER['REQUEST_URI'] ?? '/';
$pathname = rawurldecode(parse_url($uri, PHP_URL_PATH) ?: '/');

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/**
 * Envia resposta JSON padronizada.
 */
function responderJSON(int $status, $payload): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Executa o executável ponte em C# (.NET Framework) e retorna o JSON decodificado.
 */
function executarCSharp(string $bridgePath, array $args): array
{
    if (!file_exists($bridgePath)) {
        return ['error' => 'Módulo C# (LojistaPRO.Bridge.exe) não encontrado.', 'code' => 500];
    }

    $escapedArgs = array_map(static function (string $arg): string {
        return escapeshellarg($arg);
    }, $args);

    $cmd = escapeshellarg($bridgePath) . ' ' . implode(' ', $escapedArgs);
    $output = [];
    $exitCode = 0;
    exec($cmd, $output, $exitCode);

    $raw = trim(implode("\n", $output));
    $decoded = json_decode($raw, true);

    if (!is_array($decoded)) {
        return [
            'error' => 'Resposta inválida do módulo C#: ' . ($raw !== '' ? $raw : "código $exitCode"),
            'code' => 500,
        ];
    }

    return ['data' => $decoded, 'code' => 200];
}

// --- ENDPOINTS DA API ---

// GET /api/status
if ($pathname === '/api/status' && $method === 'GET') {
    responderJSON(200, [
        'status' => 'online',
        'backend' => 'PHP ' . PHP_VERSION,
        'csharpIntegrado' => file_exists($csharpBridge),
        'timestamp' => gmdate('c'),
    ]);
}

// GET /api/db
if ($pathname === '/api/db' && $method === 'GET') {
    if (!file_exists($dbFile)) {
        responderJSON(404, ['exists' => false, 'message' => 'Nenhum banco salvo ainda']);
    }

    $raw = file_get_contents($dbFile);
    if ($raw === false) {
        responderJSON(500, ['error' => 'Erro ao ler banco de dados local']);
    }

    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    echo $raw;
    exit;
}

// POST /api/db
if ($pathname === '/api/db' && $method === 'POST') {
    $body = file_get_contents('php://input');
    if ($body === false || $body === '') {
        responderJSON(400, ['error' => 'Corpo da requisição vazio']);
    }

    json_decode($body);
    if (json_last_error() !== JSON_ERROR_NONE) {
        responderJSON(400, ['error' => 'JSON inválido fornecido']);
    }

    if (file_put_contents($dbFile, $body) === false) {
        responderJSON(500, ['error' => 'Erro ao gravar database.json']);
    }

    responderJSON(200, ['success' => true, 'savedAt' => gmdate('c')]);
}

// GET /api/csharp/status
if ($pathname === '/api/csharp/status' && $method === 'GET') {
    $res = executarCSharp($csharpBridge, ['--info']);
    if (isset($res['error'])) {
        responderJSON(500, ['ativo' => false, 'error' => $res['error']]);
    }
    responderJSON(200, $res['data']);
}

// POST /api/csharp/imprimir
if ($pathname === '/api/csharp/imprimir' && $method === 'POST') {
    $body = file_get_contents('php://input') ?: '{}';
    $payload = json_decode($body, true);

    if (!is_array($payload) || empty($payload['texto'])) {
        responderJSON(400, ['success' => false, 'error' => 'Texto do cupom não informado.']);
    }

    $tempFile = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'lojistapro_cupom_' . uniqid() . '.txt';
    if (file_put_contents($tempFile, (string)$payload['texto']) === false) {
        responderJSON(500, ['success' => false, 'error' => 'Falha ao criar arquivo temporário de impressão.']);
    }

    $args = ['--imprimir', $tempFile];
    if (!empty($payload['impressora'])) {
        $args[] = (string)$payload['impressora'];
    }

    $res = executarCSharp($csharpBridge, $args);
    @unlink($tempFile);

    if (isset($res['error']) || empty($res['data']['success'])) {
        responderJSON(500, [
            'success' => false,
            'error' => $res['data']['error'] ?? $res['error'] ?? 'Falha ao imprimir via C#',
        ]);
    }

    responderJSON(200, $res['data']);
}

// POST /api/csharp/exportar-csv
if ($pathname === '/api/csharp/exportar-csv' && $method === 'POST') {
    if (!file_exists($dbFile)) {
        responderJSON(404, ['success' => false, 'error' => 'Banco de dados ainda não foi salvo no servidor.']);
    }

    $tempCsv = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'lojistapro_vendas_' . uniqid() . '.csv';
    $res = executarCSharp($csharpBridge, ['--relatorio-csv', $dbFile, $tempCsv]);

    if (isset($res['error']) || empty($res['data']['success']) || !file_exists($tempCsv)) {
        @unlink($tempCsv);
        responderJSON(500, [
            'success' => false,
            'error' => $res['data']['error'] ?? $res['error'] ?? 'Erro ao gerar CSV via C#',
        ]);
    }

    $csvContent = file_get_contents($tempCsv);
    @unlink($tempCsv);

    http_response_code(200);
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="relatorio_vendas_csharp.csv"');
    echo $csvContent;
    exit;
}

// --- ARQUIVOS ESTÁTICOS (Servidor Embutido PHP) ---
if ($pathname !== '/' && $pathname !== '') {
    $requestedFile = realpath($publicDir . DIRECTORY_SEPARATOR . ltrim($pathname, '/\\'));
    $realPublic = realpath($publicDir);
    if ($requestedFile !== false && $realPublic !== false && strpos($requestedFile, $realPublic) === 0 && is_file($requestedFile)) {
        return false; // Deixa o servidor embutido do PHP servir CSS/JS/imagens com o MIME correto
    }
}

$indexPath = $publicDir . DIRECTORY_SEPARATOR . 'index.html';
if (file_exists($indexPath)) {
    http_response_code(200);
    header('Content-Type: text/html; charset=utf-8');
    readfile($indexPath);
    exit;
}

http_response_code(404);
echo 'Arquivo não encontrado';
