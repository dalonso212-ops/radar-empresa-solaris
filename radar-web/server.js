const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';

function callClaude(lat, lon, radiusKm, sectors, res) {
  const prompt = `Busca establecimientos reales en un radio de ${radiusKm} km desde lat=${lat}, lon=${lon} (zona de esa ubicación en España).
Sectores solicitados: ${sectors}

Devuelve ÚNICAMENTE un JSON válido con este formato exacto, sin texto adicional ni markdown:
{"empresas":[{"nombre":"nombre real","sector":"Hoteles|Restaurantes|Bares|Cafeterías|Industria|Congelados","distancia_km":1.2,"horario":"Mo-Su 08:00-23:00","direccion":"Calle y número","telefono":"","web":""}]}

Entre 20 y 35 resultados reales y variados. Para horarios usa formato estándar (Mo-Su, Mo-Fr, 24/7). Responde SOLO con el JSON.`;

  const body = JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    messages: [{ role: 'user', content: prompt }]
  });

  const options = {
    hostname: 'api.anthropic.com',
    path: '/v1/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'Content-Length': Buffer.byteLength(body)
    }
  };

  const req = https.request(options, apiRes => {
    let data = '';
    apiRes.on('data', chunk => { data += chunk; });
    apiRes.on('end', () => {
      try {
        const parsed = JSON.parse(data);
        const text = (parsed.content || []).map(b => b.text || '').join('');
        const clean = text.replace(/```json|```/g, '').trim();
        const match = clean.match(/\{[\s\S]*\}/);
        const json = match ? JSON.parse(match[0]) : { empresas: [] };
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify(json));
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Error procesando respuesta: ' + e.message }));
      }
    });
  });

  req.on('error', e => {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: e.message }));
  });

  req.setTimeout(30000, () => {
    req.destroy();
    res.writeHead(504, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Timeout' }));
  });

  req.write(body);
  req.end();
}

function serveStatic(filePath, res) {
  const ext = path.extname(filePath);
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': mime[ext] || 'text/plain' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, GET', 'Access-Control-Allow-Headers': 'Content-Type' });
    res.end(); return;
  }

  if (req.method === 'POST' && parsed.pathname === '/api/buscar') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { lat, lon, radiusKm, sectors } = JSON.parse(body);
        if (!ANTHROPIC_API_KEY) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Falta la variable de entorno ANTHROPIC_API_KEY' }));
          return;
        }
        callClaude(lat, lon, radiusKm, sectors, res);
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'JSON inválido: ' + e.message }));
      }
    });
    return;
  }

  const filePath = path.join(__dirname, 'public', parsed.pathname === '/' ? 'index.html' : parsed.pathname);
  serveStatic(filePath, res);
});

server.listen(PORT, () => {
  console.log(`Radar Empresa by Solaris → http://localhost:${PORT}`);
  if (!ANTHROPIC_API_KEY) console.warn('⚠ ANTHROPIC_API_KEY no configurada. Configúrala como variable de entorno.');
});
