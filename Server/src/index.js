// Server/src/index.js
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { attachSocketHandlers } from './socketHandlers.js';

const app = express();
app.use(cors());
app.get('/health', (_, res) => res.json({ ok: true }));

// serve the built web game too, so one address does everything
const DIST = fileURLToPath(new URL('../../Client/dist', import.meta.url));

// compress the page's code once at startup so phones download about a third as much
const packed = new Map();
const assets = path.join(DIST, 'assets');
for (const name of fs.existsSync(assets) ? fs.readdirSync(assets) : []) {
  const type = name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : null;
  if (type) packed.set(`/assets/${name}`, { type, body: zlib.gzipSync(fs.readFileSync(path.join(assets, name)), { level: 9 }) });
}
// asset names change with every build, so phones can keep them forever
const FOREVER = 'public, max-age=31536000, immutable';
app.use((req, res, next) => {
  const file = packed.get(req.path);
  if (!file || !req.acceptsEncodings('gzip')) return next();
  res.set({ 'Content-Type': `${file.type}; charset=utf-8`, 'Content-Encoding': 'gzip', 'Cache-Control': FOREVER, Vary: 'Accept-Encoding' });
  res.send(file.body);
});
app.use(express.static(DIST, {
  setHeaders: (res, filePath) => {
    res.set('Cache-Control', filePath.startsWith(assets) ? FOREVER : 'no-cache');
  },
}));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

io.on('connection', socket => attachSocketHandlers(io, socket));

const PORT = process.env.PORT || process.env.SERVER_PORT || 4000;
server.listen(PORT, '0.0.0.0', () => console.log(`Ludo server on :${PORT}`));