// Input handler for keyboard controls
class InputHandler {
  constructor() {
    this.keys = {};
    this.currentDirection = {
      up: false,
      down: false,
      left: false,
      right: false
    };
    
    this.onMove = null;
    this.onAttack = null;
    this.onBlockStart = null;
    this.onBlockEnd = null;
    
    this.lastAttackTime = 0;
    this.attackCooldown = 200; // ms between attacks
    this.isBlocking = false;
    
    this.initializeEventListeners();
  }

  initializeEventListeners() {
    // Keyboard events
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    
    // Prevent context menu on right click
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  handleKeyDown(e) {
    // Prevent default for game keys
    if (this.isGameKey(e.key)) {
      e.preventDefault();
    }
    
    // Track key state
    this.keys[e.key.toLowerCase()] = true;
    
    // Handle movement
    this.updateMovement();
    
    // Handle attack
    if (e.key === ' ') {
      this.handleAttack();
    }
    
    // Handle block
    if (e.key === 'Shift') {
      this.handleBlockStart();
    }
  }

  handleKeyUp(e) {
    this.keys[e.key.toLowerCase()] = false;
    
    // Update movement
    this.updateMovement();
    
    // Handle block end
    if (e.key === 'Shift') {
      this.handleBlockEnd();
    }
  }

  updateMovement() {
    const oldDirection = { ...this.currentDirection };
    
    // Check movement keys
    this.currentDirection.up = this.keys['w'] || this.keys['arrowup'];
    this.currentDirection.down = this.keys['s'] || this.keys['arrowdown'];
    this.currentDirection.left = this.keys['a'] || this.keys['arrowleft'];
    this.currentDirection.right = this.keys['d'] || this.keys['arrowright'];
    
    // Send movement update if changed
    if (this.onMove && this.hasDirectionChanged(oldDirection, this.currentDirection)) {
      this.onMove(this.currentDirection);
    }
  }

  handleAttack() {
    const currentTime = Date.now();
    if (currentTime - this.lastAttackTime < this.attackCooldown) {
      return;
    }
    
    this.lastAttackTime = currentTime;
    
    if (this.onAttack) {
      this.onAttack();
    }
  }

  handleBlockStart() {
    if (this.isBlocking) return;
    
    this.isBlocking = true;
    
    if (this.onBlockStart) {
      this.onBlockStart();
    }
  }

  handleBlockEnd() {
    if (!this.isBlocking) return;
    
    this.isBlocking = false;
    
    if (this.onBlockEnd) {
      this.onBlockEnd();
    }
  }

  isGameKey(key) {
    const gameKeys = [
      'w', 'a', 's', 'd',
      'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
      ' ', 'shift'
    ];
    
    return gameKeys.includes(key.toLowerCase());
  }

  hasDirectionChanged(oldDir, newDir) {
    return oldDir.up !== newDir.up ||
           oldDir.down !== newDir.down ||
           oldDir.left !== newDir.left ||
           oldDir.right !== newDir.right;
  }

  update() {
    // This method can be used for continuous updates if needed
    // Currently, input is handled event-driven
  }

  reset() {
    this.keys = {};
    this.currentDirection = {
      up: false,
      down: false,
      left: false,
      right: false
    };
    this.isBlocking = false;
    this.lastAttackTime = 0;
  }

  // Get current input state for debugging
  getState() {
    return {
      keys: { ...this.keys },
      direction: { ...this.currentDirection },
      isBlocking: this.isBlocking,
      lastAttackTime: this.lastAttackTime
    };
  }
}
