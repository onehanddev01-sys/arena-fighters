// Main game client - handles networking and game state
class GameClient {
  constructor() {
    this.socket = null;
    this.currentScreen = 'menu';
    this.roomCode = null;
    this.nickname = null;
    this.isHost = false;
    this.players = [];
    this.gameState = null;
    this.myPlayerId = null;
    
    // UI elements
    this.menuScreen = document.getElementById('menuScreen');
    this.waitingScreen = document.getElementById('waitingScreen');
    this.gameScreen = document.getElementById('gameScreen');
    
    this.initializeUI();
    this.initializeNetworking();
  }

  initializeUI() {
    // Menu screen
    this.nicknameInput = document.getElementById('nickname');
    this.createRoomBtn = document.getElementById('createRoomBtn');
    this.joinRoomBtn = document.getElementById('joinRoomBtn');
    this.joinRoomGroup = document.getElementById('joinRoomGroup');
    this.roomCodeInput = document.getElementById('roomCode');
    this.confirmJoinBtn = document.getElementById('confirmJoinBtn');
    this.cancelJoinBtn = document.getElementById('cancelJoinBtn');
    this.menuError = document.getElementById('menuError');
    
    // Waiting screen
    this.roomCodeDisplay = document.getElementById('roomCodeDisplay');
    this.playersList = document.getElementById('playersList');
    this.startGameBtn = document.getElementById('startGameBtn');
    this.leaveRoomBtn = document.getElementById('leaveRoomBtn');
    this.waitingError = document.getElementById('waitingError');
    
    // Game screen
    this.canvas = document.getElementById('gameCanvas');
    this.playerName = document.getElementById('playerName');
    this.playerHealth = document.getElementById('playerHealth');
    this.playerStamina = document.getElementById('playerStamina');
    this.winnerOverlay = document.getElementById('winnerOverlay');
    this.winnerText = document.getElementById('winnerText');
    
    // Event listeners
    this.createRoomBtn.addEventListener('click', () => this.createRoom());
    this.joinRoomBtn.addEventListener('click', () => this.showJoinRoom());
    this.confirmJoinBtn.addEventListener('click', () => this.joinRoom());
    this.cancelJoinBtn.addEventListener('click', () => this.hideJoinRoom());
    this.startGameBtn.addEventListener('click', () => this.startGame());
    this.leaveRoomBtn.addEventListener('click', () => this.leaveRoom());
    
    // Enter key support
    this.nicknameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.createRoom();
    });
    
    this.roomCodeInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.joinRoom();
    });
  }

  initializeNetworking() {
    // Determine server URL
    const serverUrl = window.location.origin;
    this.socket = io(serverUrl);
    
    // Connection events
    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.myPlayerId = this.socket.id;
    });
    
    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.showScreen('menu');
      this.showError('menuError', 'Disconnected from server');
    });
    
    // Room events
    this.socket.on('room_created', (data) => {
      this.roomCode = data.roomCode;
      this.showScreen('waiting');
      this.roomCodeDisplay.textContent = this.roomCode;
    });
    
    this.socket.on('room_joined', (data) => {
      this.roomCode = data.roomCode;
      this.isHost = data.isHost;
      this.showScreen('waiting');
      this.roomCodeDisplay.textContent = this.roomCode;
      this.updatePlayersList(data.players);
    });
    
    this.socket.on('room_updated', (data) => {
      this.updatePlayersList(data.players);
    });
    
    this.socket.on('room_error', (message) => {
      this.showError('waitingError', message);
    });
    
    this.socket.on('host_assigned', () => {
      this.isHost = true;
      this.updateStartGameButton();
    });
    
    this.socket.on('player_disconnected', (playerId) => {
      console.log('Player disconnected:', playerId);
    });
    
    // Game events
    this.socket.on('game_starting', () => {
      this.showScreen('game');
      this.initializeGame();
    });
    
    this.socket.on('state_update', (state) => {
      this.gameState = state;
      this.updateGameUI();
    });
    
    this.socket.on('combat_event', (event) => {
      this.handleCombatEvent(event);
    });
    
    this.socket.on('game_over', (data) => {
      this.handleGameOver(data);
    });
  }

  // Screen management
  showScreen(screenName) {
    this.currentScreen = screenName;
    
    // Hide all screens
    this.menuScreen.classList.remove('active');
    this.waitingScreen.classList.remove('active');
    this.gameScreen.classList.remove('active');
    
    // Show current screen
    switch (screenName) {
      case 'menu':
        this.menuScreen.classList.add('active');
        break;
      case 'waiting':
        this.waitingScreen.classList.add('active');
        break;
      case 'game':
        this.gameScreen.classList.add('active');
        break;
    }
  }

  showError(errorElementId, message) {
    const errorElement = document.getElementById(errorElementId);
    errorElement.textContent = message;
    errorElement.style.display = 'block';
    
    setTimeout(() => {
      errorElement.style.display = 'none';
    }, 5000);
  }

  // Room management
  createRoom() {
    const nickname = this.nicknameInput.value.trim();
    if (!nickname) {
      this.showError('menuError', 'Please enter a nickname');
      return;
    }
    
    this.nickname = nickname;
    this.socket.emit('create_room', { nickname });
  }

  showJoinRoom() {
    this.joinRoomGroup.style.display = 'block';
    this.roomCodeInput.focus();
  }

  hideJoinRoom() {
    this.joinRoomGroup.style.display = 'none';
    this.roomCodeInput.value = '';
  }

  joinRoom() {
    const nickname = this.nicknameInput.value.trim();
    const roomCode = this.roomCodeInput.value.trim();
    
    if (!nickname) {
      this.showError('menuError', 'Please enter a nickname');
      return;
    }
    
    if (!roomCode || roomCode.length !== 4) {
      this.showError('menuError', 'Please enter a valid 4-letter room code');
      return;
    }
    
    this.nickname = nickname;
    this.socket.emit('join_room', { nickname, roomCode });
  }

  leaveRoom() {
    this.socket.emit('leave_room');
    this.showScreen('menu');
    this.roomCode = null;
    this.isHost = false;
  }

  startGame() {
    this.socket.emit('start_game');
  }

  updatePlayersList(players) {
    this.players = players;
    this.playersList.innerHTML = '';
    
    players.forEach(player => {
      const playerDiv = document.createElement('div');
      playerDiv.className = 'player-item';
      if (player.isHost) {
        playerDiv.classList.add('host');
      }
      
      playerDiv.innerHTML = `
        <span>${player.nickname}</span>
        <span>${player.isHost ? '👑 Host' : ''}</span>
      `;
      
      this.playersList.appendChild(playerDiv);
    });
    
    this.updateStartGameButton();
  }

  updateStartGameButton() {
    if (this.isHost && this.players.length >= 2) {
      this.startGameBtn.style.display = 'block';
    } else {
      this.startGameBtn.style.display = 'none';
    }
  }

  // Game initialization
  initializeGame() {
    if (!this.renderer) {
      this.renderer = new Renderer(this.canvas);
      this.input = new InputHandler();
    }
    
    this.renderer.reset();
    this.input.reset();
    
    // Set up input handlers
    this.input.onMove = (direction) => {
      this.socket.emit('move', direction);
    };
    
    this.input.onAttack = () => {
      this.socket.emit('attack');
    };
    
    this.input.onBlockStart = () => {
      this.socket.emit('block_start');
    };
    
    this.input.onBlockEnd = () => {
      this.socket.emit('block_end');
    };
    
    // Start game loop
    this.gameLoop();
  }

  updateGameUI() {
    if (!this.gameState) return;
    
    // Update player UI
    const myPlayer = this.gameState.players.find(p => p.id === this.myPlayerId);
    if (myPlayer) {
      this.playerName.textContent = myPlayer.nickname;
      this.playerHealth.style.width = `${myPlayer.health}%`;
      this.playerStamina.style.width = `${myPlayer.stamina}%`;
    }
    
    // Update renderer
    if (this.renderer) {
      this.renderer.update(this.gameState);
    }
  }

  handleCombatEvent(event) {
    // Show combat effects
    if (this.renderer) {
      this.renderer.showCombatEffect(event);
    }
  }

  handleGameOver(data) {
    this.winnerText.textContent = `${data.winner} Wins!`;
    this.winnerOverlay.classList.add('show');
    
    setTimeout(() => {
      this.winnerOverlay.classList.remove('show');
    }, 3000);
  }

  gameLoop() {
    if (this.currentScreen !== 'game') return;
    
    // Update input
    if (this.input) {
      this.input.update();
    }
    
    // Render
    if (this.renderer) {
      this.renderer.render();
    }
    
    requestAnimationFrame(() => this.gameLoop());
  }
}

// Initialize game client when page loads
const gameClient = new GameClient();
