// Main server entry point
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const NetworkManager = require('./src/network');

const app = express();
const server = http.createServer(app);

// Configure CORS
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? ['https://arena-fighters.onrender.com', 'https://arena-fighters.onrender.com/'] : true, // Allow all in dev
  methods: ['GET', 'POST']
}));

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? ['https://arena-fighters.onrender.com', 'https://arena-fighters.onrender.com/'] : true,
    methods: ['GET', 'POST']
  }
});

// Serve static files (client)
app.use(express.static(path.join(__dirname, '../client')));

// API routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/rooms', (req, res) => {
  res.json(networkManager.getRoomList());
});

// Serve client for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Initialize network manager
const networkManager = new NetworkManager(io);

// Socket connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);
  
  // Room management events
  socket.on('create_room', (data) => {
    const { nickname } = data;
    if (!nickname || nickname.length > 12) {
      socket.emit('room_error', 'Invalid nickname');
      return;
    }
    
    const roomCode = networkManager.createRoom(socket, nickname.trim());
    console.log(`Room created: ${roomCode} by ${nickname}`);
  });
  
  socket.on('join_room', (data) => {
    const { roomCode, nickname } = data;
    if (!nickname || nickname.length > 12) {
      socket.emit('room_error', 'Invalid nickname');
      return;
    }
    
    const success = networkManager.joinRoom(socket, roomCode.toUpperCase().trim(), nickname.trim());
    if (success) {
      console.log(`Player ${nickname} joined room ${roomCode}`);
    }
  });
  
  socket.on('start_game', () => {
    networkManager.startGame(socket);
  });
  
  // Game input events
  socket.on('move', (data) => {
    networkManager.handleMove(socket, data);
  });
  
  socket.on('attack', () => {
    networkManager.handleAttack(socket);
  });
  
  socket.on('block_start', () => {
    networkManager.handleBlockStart(socket);
  });
  
  socket.on('block_end', () => {
    networkManager.handleBlockEnd(socket);
  });
  
  // Disconnection
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    networkManager.leaveRoom(socket);
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Arena Fighter server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
