// Per-room game loop running at 60 ticks per second
const { PlayerState } = require('./playerState');
const Physics = require('./physics');
const Combat = require('./combat');

class GameLoop {
  constructor(roomCode, onStateUpdate, onCombatEvent, onGameOver) {
    this.roomCode = roomCode;
    this.players = new Map();
    this.isRunning = false;
    this.lastTime = 0;
    this.tickRate = 60; // 60 ticks per second
    this.tickInterval = 1000 / this.tickRate;
    this.stateUpdateRate = 20; // 20Hz state updates
    this.stateUpdateAccumulator = 0;
    
    // Game bounds
    this.bounds = {
      width: 800,
      height: 600
    };
    
    // Callbacks
    this.onStateUpdate = onStateUpdate;
    this.onCombatEvent = onCombatEvent;
    this.onGameOver = onGameOver;
    
    // Game state
    this.gameActive = false;
    this.winner = null;
    this.resetTimer = 0;
  }

  addPlayer(socketId, nickname) {
    if (this.players.has(socketId)) return false;
    
    // Spawn player at random position
    const x = Math.random() * (this.bounds.width - 100) + 50;
    const y = Math.random() * (this.bounds.height - 100) + 50;
    
    const player = new PlayerState(socketId, nickname, x, y);
    this.players.set(socketId, player);
    
    return true;
  }

  removePlayer(socketId) {
    return this.players.delete(socketId);
  }

  getPlayer(socketId) {
    return this.players.get(socketId);
  }

  startGame() {
    if (this.players.size < 2) return false;
    
    // Reset all players
    this.players.forEach(player => {
      player.health = 100;
      player.stamina = 100;
      player.isAlive = true;
      player.setState('idle');
      player.x = Math.random() * (this.bounds.width - 100) + 50;
      player.y = Math.random() * (this.bounds.height - 100) + 50;
    });
    
    this.gameActive = true;
    this.winner = null;
    this.resetTimer = 0;
    
    if (!this.isRunning) {
      this.isRunning = true;
      this.lastTime = performance.now();
      this.tick();
    }
    
    return true;
  }

  stopGame() {
    this.isRunning = false;
    this.gameActive = false;
  }

  tick() {
    if (!this.isRunning) return;
    
    const currentTime = performance.now();
    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1); // Cap at 100ms
    this.lastTime = currentTime;
    
    // Update game state
    this.update(deltaTime);
    
    // Send state updates at 20Hz
    this.stateUpdateAccumulator += deltaTime;
    if (this.stateUpdateAccumulator >= 1 / this.stateUpdateRate) {
      this.broadcastStateUpdate();
      this.stateUpdateAccumulator = 0;
    }
    
    // Schedule next tick
    setTimeout(() => this.tick(), this.tickInterval);
  }

  update(deltaTime) {
    if (!this.gameActive) {
      // Handle reset timer
      if (this.resetTimer > 0) {
        this.resetTimer -= deltaTime;
        if (this.resetTimer <= 0) {
          this.startGame(); // Restart game
        }
      }
      return;
    }
    
    // Update all players
    this.players.forEach(player => {
      player.update(deltaTime);
      
      // Resolve wall collisions
      Physics.resolveWallCollision(player, this.bounds);
    });
    
    // Resolve combat
    const combatEvents = Combat.resolveCombat(Array.from(this.players.values()), performance.now());
    
    // Send combat events
    combatEvents.forEach(event => {
      this.onCombatEvent?.(this.roomCode, event);
    });
    
    // Check win condition
    const winner = Combat.checkWinCondition(Array.from(this.players.values()));
    if (winner) {
      this.winner = winner;
      this.gameActive = false;
      this.resetTimer = 3; // 3 second reset
      
      this.onGameOver?.(this.roomCode, {
        winner: winner.nickname,
        playerId: winner.id
      });
    }
  }

  broadcastStateUpdate() {
    const state = {
      players: Array.from(this.players.values()).map(p => p.getSerializableState()),
      gameActive: this.gameActive,
      winner: this.winner ? this.winner.nickname : null,
      resetTimer: this.resetTimer
    };
    
    this.onStateUpdate?.(this.roomCode, state);
  }

  // Input handlers
  handleMove(socketId, direction) {
    const player = this.getPlayer(socketId);
    if (!player || !this.gameActive) return;
    
    Physics.updateMovement(player, direction, 1 / this.tickRate, this.bounds);
  }

  handleAttack(socketId) {
    const player = this.getPlayer(socketId);
    if (!player || !this.gameActive) return;
    
    // Check attack cooldown
    const currentTime = performance.now();
    if (currentTime - player.lastAttackTime < 500) return; // 500ms cooldown
    
    if (player.setState('attack_windup', 0.2)) { // 200ms windup
      player.lastAttackTime = currentTime;
    }
  }

  handleBlockStart(socketId) {
    const player = this.getPlayer(socketId);
    if (!player || !this.gameActive) return;
    
    if (player.stamina > 0) {
      player.setState('blocking');
    }
  }

  handleBlockEnd(socketId) {
    const player = this.getPlayer(socketId);
    if (!player) return;
    
    if (player.state === 'blocking') {
      player.setState('idle');
    }
  }

  getGameState() {
    return {
      players: Array.from(this.players.values()).map(p => p.getSerializableState()),
      gameActive: this.gameActive,
      bounds: this.bounds
    };
  }
}

module.exports = GameLoop;
