const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { setupWSConnection, ydoc } = require('./collab');
const aiService = require('./aiService');
const WebSocket = require('ws');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(express.json());

// Socket.IO setup for chat and AI
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// WebSocket server for Yjs
const wss = new WebSocket.Server({ noServer: true });

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Chat messages
  socket.on('chat:message', (data) => {
    io.emit('chat:message', {
      ...data,
      timestamp: new Date().toISOString()
    });
  });

  // AI code generation
  socket.on('ai:generate', async (data) => {
    const { prompt, language, model } = data;
    try {
      const result = await aiService.generateCode(prompt, language, model);
      socket.emit('ai:response', result);
    } catch (error) {
      socket.emit('ai:error', { error: error.message });
    }
  });

  // AI code explanation
  socket.on('ai:explain', async (data) => {
    const { code, language, model } = data;
    try {
      const result = await aiService.explainCode(code, language, model);
      socket.emit('ai:response', result);
    } catch (error) {
      socket.emit('ai:error', { error: error.message });
    }
  });

  // AI code fixing
  socket.on('ai:fix', async (data) => {
    const { code, language, error, model } = data;
    try {
      const result = await aiService.fixCode(code, language, error, model);
      socket.emit('ai:response', result);
    } catch (error) {
      socket.emit('ai:error', { error: error.message });
    }
  });

  // AI code improvement
  socket.on('ai:improve', async (data) => {
    const { code, language, model } = data;
    try {
      const result = await aiService.improveCode(code, language, model);
      socket.emit('ai:response', result);
    } catch (error) {
      socket.emit('ai:error', { error: error.message });
    }
  });

  // User presence
  socket.on('user:join', (data) => {
    socket.broadcast.emit('user:joined', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Yjs WebSocket connection handling
wss.on('connection', (socket, request) => {
  setupWSConnection(socket, request);
});

// Upgrade HTTP to WebSocket for Yjs
server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  
  if (pathname === '/yjs') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API endpoint for AI (REST alternative)
app.post('/api/ai/generate', async (req, res) => {
  try {
    const { prompt, language, model } = req.body;
    const result = await aiService.generateCode(prompt, language, model);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Yjs collaboration available at ws://localhost:${PORT}/yjs`);
  console.log(`💬 Socket.IO chat and AI available at http://localhost:${PORT}`);
});

module.exports = server;
