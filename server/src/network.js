// Network and room management
const GameLoop = require('./gameLoop');

class NetworkManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomCode -> room data
    this.playerRooms = new Map(); // socketId -> roomCode
  }

  generateRoomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code;
    do {
      code = '';
      for (let i = 0; i < 4; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (this.rooms.has(code));
    return code;
  }

  createRoom(socket, nickname) {
    const roomCode = this.generateRoomCode();
    
    const gameLoop = new GameLoop(
      roomCode,
      (roomCode, state) => this.broadcastStateUpdate(roomCode, state),
      (roomCode, event) => this.broadcastCombatEvent(roomCode, event),
      (roomCode, gameOver) => this.broadcastGameOver(roomCode, gameOver)
    );
    
    const room = {
      code: roomCode,
      hostId: socket.id,
      players: [],
      gameLoop: gameLoop,
      status: 'waiting'
    };
    
    this.rooms.set(roomCode, room);
    this.joinRoom(socket, roomCode, nickname);
    
    socket.emit('room_created', { roomCode });
    return roomCode;
  }

  joinRoom(socket, roomCode, nickname) {
    const room = this.rooms.get(roomCode);
    if (!room) {
      socket.emit('room_error', 'Room not found');
      return false;
    }
    
    if (room.players.length >= 4) {
      socket.emit('room_error', 'Room is full');
      return false;
    }
    
    if (room.players.some(p => p.socketId === socket.id)) {
      socket.emit('room_error', 'Already in room');
      return false;
    }
    
    // Add player to room
    const player = {
      socketId: socket.id,
      nickname: nickname,
      isHost: socket.id === room.hostId
    };
    
    room.players.push(player);
    this.playerRooms.set(socket.id, roomCode);
    
    // Add player to game loop
    room.gameLoop.addPlayer(socket.id, nickname);
    
    // Join socket room
    socket.join(roomCode);
    
    // Send room joined event
    socket.emit('room_joined', {
      roomCode,
      players: room.players,
      isHost: player.isHost
    });
    
    // Broadcast room update to all players
    this.broadcastRoomUpdate(roomCode);
    
    return true;
  }

  leaveRoom(socket) {
    const roomCode = this.playerRooms.get(socket.id);
    if (!roomCode) return;
    
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    // Remove player from room
    room.players = room.players.filter(p => p.socketId !== socket.id);
    this.playerRooms.delete(socket.id);
    
    // Remove player from game loop
    room.gameLoop.removePlayer(socket.id);
    
    // Leave socket room
    socket.leave(roomCode);
    
    // Handle host leaving
    if (room.hostId === socket.id && room.players.length > 0) {
      // Assign new host
      room.hostId = room.players[0].socketId;
      room.players[0].isHost = true;
      
      // Notify new host
      this.io.to(room.hostId).emit('host_assigned');
    }
    
    // Notify remaining players
    socket.to(roomCode).emit('player_disconnected', socket.id);
    this.broadcastRoomUpdate(roomCode);
    
    // Clean up empty room
    if (room.players.length === 0) {
      room.gameLoop.stopGame();
      this.rooms.delete(roomCode);
    }
  }

  startGame(socket) {
    const roomCode = this.playerRooms.get(socket.id);
    if (!roomCode) return;
    
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    if (room.hostId !== socket.id) {
      socket.emit('room_error', 'Only host can start game');
      return;
    }
    
    if (room.players.length < 2) {
      socket.emit('room_error', 'Need at least 2 players to start');
      return;
    }
    
    if (room.gameLoop.startGame()) {
      room.status = 'playing';
      this.io.to(roomCode).emit('game_starting');
    }
  }

  // Input handlers
  handleMove(socket, direction) {
    const roomCode = this.playerRooms.get(socket.id);
    if (!roomCode) return;
    
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    room.gameLoop.handleMove(socket.id, direction);
  }

  handleAttack(socket) {
    const roomCode = this.playerRooms.get(socket.id);
    if (!roomCode) return;
    
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    room.gameLoop.handleAttack(socket.id);
  }

  handleBlockStart(socket) {
    const roomCode = this.playerRooms.get(socket.id);
    if (!roomCode) return;
    
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    room.gameLoop.handleBlockStart(socket.id);
  }

  handleBlockEnd(socket) {
    const roomCode = this.playerRooms.get(socket.id);
    if (!roomCode) return;
    
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    room.gameLoop.handleBlockEnd(socket.id);
  }

  // Broadcast methods
  broadcastRoomUpdate(roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    
    this.io.to(roomCode).emit('room_updated', {
      players: room.players
    });
  }

  broadcastStateUpdate(roomCode, state) {
    this.io.to(roomCode).emit('state_update', state);
  }

  broadcastCombatEvent(roomCode, event) {
    this.io.to(roomCode).emit('combat_event', event);
  }

  broadcastGameOver(roomCode, gameOver) {
    this.io.to(roomCode).emit('game_over', gameOver);
  }

  getRoomList() {
    return Array.from(this.rooms.values()).map(room => ({
      code: room.code,
      playerCount: room.players.length,
      maxPlayers: 4,
      status: room.status
    }));
  }
}

module.exports = NetworkManager;
