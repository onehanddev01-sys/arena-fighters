// Player state machine - server authority only
const STATES = {
  IDLE: 'idle',
  MOVING: 'moving',
  ATTACK_WINDUP: 'attack_windup',
  ATTACK_ACTIVE: 'attack_active',
  ATTACK_RECOVERY: 'attack_recovery',
  BLOCKING: 'blocking',
  STUNNED: 'stunned',
  GUARD_BROKEN: 'guard_broken'
};

class PlayerState {
  constructor(id, nickname, x, y) {
    this.id = id;
    this.nickname = nickname;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 0; // radians
    this.radius = 20;
    this.health = 100;
    this.stamina = 100;
    this.state = STATES.IDLE;
    this.stateTimer = 0;
    this.comboTimer = 0;
    this.lastAttackTime = 0;
    this.isAlive = true;
    this.knockbackVx = 0;
    this.knockbackVy = 0;
    
    // Attack tracking
    this.attackPhase = null;
    this.attackTarget = null;
  }

  canTransitionTo(newState) {
    const currentState = this.state;
    
    switch (newState) {
      case STATES.MOVING:
        return currentState === STATES.IDLE || currentState === STATES.MOVING;
      
      case STATES.ATTACK_WINDUP:
        return currentState === STATES.IDLE || currentState === STATES.MOVING;
      
      case STATES.BLOCKING:
        return currentState === STATES.IDLE || currentState === STATES.MOVING;
      
      case STATES.STUNNED:
        return currentState !== STATES.STUNNED && currentState !== STATES.GUARD_BROKEN;
      
      case STATES.GUARD_BROKEN:
        return currentState === STATES.BLOCKING;
      
      default:
        return false;
    }
  }

  setState(newState, duration = 0) {
    if (!this.canTransitionTo(newState)) return false;
    
    this.state = newState;
    this.stateTimer = duration;
    
    // Reset velocities on state change
    if (newState === STATES.IDLE || newState === STATES.ATTACK_WINDUP) {
      this.vx = 0;
      this.vy = 0;
    }
    
    return true;
  }

  update(deltaTime) {
    // Update state timers
    if (this.stateTimer > 0) {
      this.stateTimer -= deltaTime;
      
      // Handle state timeouts
      if (this.stateTimer <= 0) {
        this.handleStateTimeout();
      }
    }
    
    // Update combo timer
    if (this.comboTimer > 0) {
      this.comboTimer -= deltaTime;
    }
    
    // Apply knockback
    if (Math.abs(this.knockbackVx) > 0.1 || Math.abs(this.knockbackVy) > 0.1) {
      this.x += this.knockbackVx * deltaTime;
      this.y += this.knockbackVy * deltaTime;
      this.knockbackVx *= 0.9; // Friction
      this.knockbackVy *= 0.9;
    } else {
      this.knockbackVx = 0;
      this.knockbackVy = 0;
    }
    
    // Regenerate stamina when not blocking
    if (this.state !== STATES.BLOCKING && this.stamina < 100) {
      this.stamina = Math.min(100, this.stamina + 20 * deltaTime);
    }
    
    // Check death
    if (this.health <= 0 && this.isAlive) {
      this.isAlive = false;
      this.setState(STATES.IDLE);
    }
  }

  handleStateTimeout() {
    switch (this.state) {
      case STATES.ATTACK_WINDUP:
        this.setState(STATES.ATTACK_ACTIVE, 0.1); // 100ms active hit frame
        break;
      
      case STATES.ATTACK_ACTIVE:
        this.setState(STATES.ATTACK_RECOVERY, 0.4); // 400ms recovery
        break;
      
      case STATES.ATTACK_RECOVERY:
        this.setState(STATES.IDLE);
        break;
      
      case STATES.STUNNED:
        this.setState(STATES.IDLE);
        break;
      
      case STATES.GUARD_BROKEN:
        this.setState(STATES.IDLE);
        this.stamina = 50; // Restore some stamina after guard break
        break;
    }
  }

  getFrontDirection() {
    return {
      x: Math.cos(this.facing),
      y: Math.sin(this.facing)
    };
  }

  isFacing(target) {
    const toTarget = {
      x: target.x - this.x,
      y: target.y - this.y
    };
    const distance = Math.sqrt(toTarget.x * toTarget.x + toTarget.y * toTarget.y);
    if (distance === 0) return true;
    
    toTarget.x /= distance;
    toTarget.y /= distance;
    
    const front = this.getFrontDirection();
    const dot = front.x * toTarget.x + front.y * toTarget.y;
    return dot > 0; // Target is in front hemisphere
  }

  takeDamage(damage, fromDirection, isBackstab = false) {
    if (!this.isAlive) return;
    
    // Apply damage
    this.health = Math.max(0, this.health - damage);
    
    // Apply knockback
    const knockbackForce = isBackstab ? 400 : 300;
    this.knockbackVx = fromDirection.x * knockbackForce;
    this.knockbackVy = fromDirection.y * knockbackForce;
    
    // Set combo timer for potential follow-up
    this.comboTimer = 0.5; // 500ms combo window
  }

  blockHit() {
    this.stamina = Math.max(0, this.stamina - 30);
    
    if (this.stamina === 0) {
      this.setState(STATES.GUARD_BROKEN, 1.0); // 1 second guard break
    }
  }

  perfectBlock() {
    // Perfect block (parry) - attacker gets stunned
    this.stamina = Math.max(0, this.stamina - 10); // Less stamina cost for perfect block
  }

  getSerializableState() {
    return {
      id: this.id,
      nickname: this.nickname,
      x: this.x,
      y: this.y,
      facing: this.facing,
      health: this.health,
      stamina: this.stamina,
      state: this.state,
      isAlive: this.isAlive,
      attackPhase: this.state === STATES.ATTACK_ACTIVE ? 'active' : null
    };
  }
}

module.exports = { PlayerState, STATES };
