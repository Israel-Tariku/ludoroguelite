// Server/src/index.js
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { attachSocketHandlers } from './socketHandlers.js';

const app = express();
app.use(cors());
app.get('/health', (_, res) => res.json({ ok: true }));

// serve the built web game too, so one address does everything
app.use(express.static(fileURLToPath(new URL('../../Client/dist', import.meta.url))));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

io.on('connection', socket => attachSocketHandlers(io, socket));

const PORT = process.env.PORT || process.env.SERVER_PORT || 4000;
server.listen(PORT, '0.0.0.0', () => console.log(`Ludo server on :${PORT}`));