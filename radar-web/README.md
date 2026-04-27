# Radar Empresa by Solaris

Buscador de empresas por radio con IA, exportación a Excel y botón de geolocalización.

---

## Arranque rápido (local)

```bash
# 1. Configura tu API key de Anthropic
export ANTHROPIC_API_KEY=sk-ant-...

# 2. Arranca el servidor (sin npm install — solo Node.js nativo)
node server.js

# 3. Abre el navegador
http://localhost:3000
```

---

## Despliegue en Railway (recomendado — gratis)

1. Crea cuenta en https://railway.app
2. **New Project → Deploy from GitHub**
3. Sube esta carpeta a un repositorio de GitHub
4. En Railway: **Variables → Add Variable**
   - Nombre: `ANTHROPIC_API_KEY`
   - Valor: `sk-ant-api03-...` (tu clave de Anthropic)
5. Railway despliega automáticamente
6. Obtienes una URL pública tipo `https://radar-empresa.up.railway.app`

---

## Despliegue en Render (alternativa gratis)

1. Crea cuenta en https://render.com
2. **New → Web Service** → conecta tu repo de GitHub
3. Build Command: *(dejar vacío)*
4. Start Command: `node server.js`
5. En **Environment Variables** añade `ANTHROPIC_API_KEY`
6. Plan: **Free**

---

## Despliegue en VPS / servidor propio

```bash
# Subir archivos
scp -r radar-web/ usuario@tu-servidor.com:/var/www/

# En el servidor
cd /var/www/radar-web
export ANTHROPIC_API_KEY=sk-ant-...
node server.js

# Con PM2 para producción (no se cierra al cerrar terminal)
npm install -g pm2
ANTHROPIC_API_KEY=sk-ant-... pm2 start server.js --name radar-empresa
pm2 save && pm2 startup
```

---

## Dónde conseguir la API key de Anthropic

1. Ve a https://console.anthropic.com
2. **API Keys → Create Key**
3. Copia la clave (empieza por `sk-ant-`)
4. Úsala como variable de entorno `ANTHROPIC_API_KEY`

---

## Estructura del proyecto

```
radar-web/
  server.js        ← Servidor Node.js (sin dependencias externas)
  package.json
  README.md
  public/
    index.html     ← App completa (HTML + CSS + JS en un solo archivo)
```

## Cómo funciona

```
Navegador → POST /api/buscar → server.js → API de Claude → JSON → Tabla + Excel
```

El servidor actúa de intermediario seguro:
- La API key nunca sale del servidor
- El navegador nunca llama directamente a Anthropic
- Sin CORS, sin proxies externos, sin dependencias npm
