// server/src/index.js
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { attachSocketHandlers } from './socketHandlers.js';

const app = express();
app.use(cors());
app.use(express.json());
app.get('/health', (_, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', socket => attachSocketHandlers(io, socket));

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Ludo server on :${PORT}`));