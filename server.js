/**
 * Servidor HTTP Nativo para o Sistema de Lojistas (LojistaPro)
 * Sem dependências externas para garantir máxima estabilidade e rapidez.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const CSHARP_BRIDGE = path.join(__dirname, 'csharp', 'LojistaPRO.Bridge.exe');

function executarCSharp(args, callback) {
  if (!fs.existsSync(CSHARP_BRIDGE)) {
    return callback(new Error('Modulo C# (LojistaPRO.Bridge.exe) nao encontrado.'));
  }
  execFile(CSHARP_BRIDGE, args, { windowsHide: true, encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 }, (err, stdout, stderr) => {
    if (err && !stdout) {
      return callback(new Error(stderr || err.message));
    }
    try {
      const parsed = JSON.parse((stdout || '').trim());
      callback(null, parsed);
    } catch (parseErr) {
      callback(new Error('Resposta invalida do modulo C#: ' + (stdout || stderr || parseErr.message)));
    }
  });
}

function lerCorpoJSON(req, callback) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 50 * 1024 * 1024) req.destroy();
  });
  req.on('end', () => {
    try {
      callback(null, JSON.parse(body || '{}'), body);
    } catch (err) {
      callback(err);
    }
  });
}

// Garante que o diretório de dados existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  // Endpoint API: /api/status
  if (pathname === '/api/status' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'online', backend: 'Node.js ' + process.version, csharpIntegrado: fs.existsSync(CSHARP_BRIDGE), timestamp: new Date().toISOString() }));
    return;
  }

  // Endpoint API C#: /api/csharp/status
  if (pathname === '/api/csharp/status' && req.method === 'GET') {
    executarCSharp(['--info'], (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ativo: false, error: err.message }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    });
    return;
  }

  // Endpoint API C#: /api/csharp/imprimir
  if (pathname === '/api/csharp/imprimir' && req.method === 'POST') {
    lerCorpoJSON(req, (err, payload) => {
      if (err || !payload || !payload.texto) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: 'Texto do cupom nao informado.' }));
        return;
      }
      const tempFile = path.join(os.tmpdir(), `lojistapro_cupom_${Date.now()}.txt`);
      try {
        fs.writeFileSync(tempFile, payload.texto, 'utf8');
      } catch (writeErr) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: writeErr.message }));
        return;
      }

      const args = ['--imprimir', tempFile];
      if (payload.impressora) args.push(payload.impressora);

      executarCSharp(args, (csErr, data) => {
        try { fs.unlinkSync(tempFile); } catch (_) {}
        if (csErr || !data || data.success === false) {
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ success: false, error: (data && data.error) || (csErr && csErr.message) || 'Falha ao imprimir via C#' }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(data));
      });
    });
    return;
  }

  // Endpoint API C#: /api/csharp/exportar-csv
  if (pathname === '/api/csharp/exportar-csv' && req.method === 'POST') {
    if (!fs.existsSync(DB_FILE)) {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: 'Banco de dados ainda nao foi salvo no servidor.' }));
      return;
    }
    const tempCsv = path.join(os.tmpdir(), `lojistapro_vendas_${Date.now()}.csv`);
    executarCSharp(['--relatorio-csv', DB_FILE, tempCsv], (csErr, data) => {
      if (csErr || !data || data.success === false || !fs.existsSync(tempCsv)) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: (data && data.error) || (csErr && csErr.message) || 'Erro ao gerar CSV via C#' }));
        return;
      }
      try {
        const csvContent = fs.readFileSync(tempCsv);
        fs.unlinkSync(tempCsv);
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="relatorio_vendas_csharp.csv"'
        });
        res.end(csvContent);
      } catch (readErr) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: readErr.message }));
      }
    });
    return;
  }

  // Endpoint API: /api/db (GET - Carregar dados)
  if (pathname === '/api/db' && req.method === 'GET') {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(raw);
        return;
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Erro ao ler banco de dados local' }));
        return;
      }
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ exists: false, message: 'Nenhum banco salvo ainda' }));
      return;
    }
  }

  // Endpoint API: /api/db (POST - Salvar dados)
  if (pathname === '/api/db' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      // Previne payloads gigantes (> 50MB)
      if (body.length > 50 * 1024 * 1024) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        JSON.parse(body); // Valida formato JSON
        fs.writeFileSync(DB_FILE, body, 'utf-8');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, savedAt: new Date().toISOString() }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'JSON inválido fornecido' }));
      }
    });
    return;
  }

  // Servir arquivos estáticos
  if (pathname === '/') {
    pathname = '/index.html';
  }

  const safePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Acesso negado');
    return;
  }

  fs.stat(safePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Tenta index.html para SPA se arquivo não encontrado
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        fs.createReadStream(indexPath).pipe(res);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Arquivo não encontrado');
      return;
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(safePath).pipe(res);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`====================================================`);
  console.log(`  LojistaPro - Sistema de Gestão & PDV para Lojas   `);
  console.log(`====================================================`);
  console.log(`  Servidor rodando em: http://127.0.0.1:${PORT}     `);
  console.log(`  Pressione Ctrl+C para encerrar.                   `);
  console.log(`====================================================`);
});
