// Combat system - hit detection, damage calculation, and combat resolution
const { STATES } = require('./playerState');
const Physics = require('./physics');

// Balance values
const DAMAGE = {
  NORMAL: 15,
  BACKSTAB: 20,
  BLACK_FLASH: 35,
  BLOCKED: 5
};

const STUN_DURATION = {
  NORMAL: 500,
  PERFECT: 800,
  GUARD_BREAK: 1000
};

const KNOCKBACK = {
  NORMAL: 300,
  PERFECT: 500,
  BACKSTAB: 400
};

class Combat {
  static processAttack(attacker, target, currentTime) {
    if (!attacker.isAlive || !target.isAlive) return null;
    
    // Check if attack is in active phase
    if (attacker.state !== STATES.ATTACK_ACTIVE) return null;
    
    // Check range
    if (!Physics.isInRange(attacker, target)) return null;
    
    // Check if already hit this attack
    if (attacker.attackTarget === target.id) return null;
    
    // Determine attack type
    const isBackstab = !target.isFacing(attacker);
    const canBlock = target.state === STATES.BLOCKING && target.isFacing(attacker);
    const isPerfectBlock = canBlock && this.isPerfectBlockTiming(attacker, target);
    
    let result = {
      attacker: attacker.id,
      target: target.id,
      type: 'miss',
      damage: 0,
      stun: 0,
      knockback: 0,
      isBackstab: false,
      isBlocked: false,
      isPerfectBlock: false,
      isBlackFlash: false
    };
    
    if (isPerfectBlock) {
      // Perfect block (parry)
      result.type = 'perfect_block';
      result.isPerfectBlock = true;
      target.perfectBlock();
      attacker.setState(STATES.STUNNED, STUN_DURATION.PERFECT / 1000);
      
    } else if (canBlock && target.stamina > 0) {
      // Normal block
      result.type = 'blocked';
      result.isBlocked = true;
      result.damage = DAMAGE.BLOCKED;
      target.blockHit();
      
    } else {
      // Hit lands
      const isBlackFlash = this.isBlackFlashTiming(target, currentTime);
      
      result.isBackstab = isBackstab;
      result.isBlackFlash = isBlackFlash;
      
      // Calculate damage
      if (isBlackFlash) {
        result.damage = DAMAGE.BLACK_FLASH;
        result.type = 'black_flash';
        result.stun = STUN_DURATION.PERFECT;
        result.knockback = KNOCKBACK.PERFECT;
      } else if (isBackstab) {
        result.damage = DAMAGE.BACKSTAB;
        result.type = 'backstab';
        result.stun = STUN_DURATION.NORMAL;
        result.knockback = KNOCKBACK.BACKSTAB;
      } else {
        result.damage = DAMAGE.NORMAL;
        result.type = 'hit';
        result.stun = STUN_DURATION.NORMAL;
        result.knockback = KNOCKBACK.NORMAL;
      }
      
      // Apply damage and effects
      const fromDirection = Physics.getDirection(target, attacker);
      target.takeDamage(result.damage, fromDirection, isBackstab);
      
      if (result.stun > 0 && target.isAlive) {
        target.setState(STATES.STUNNED, result.stun / 1000);
      }
      
      // Set knockback
      target.knockbackVx = fromDirection.x * result.knockback;
      target.knockbackVy = fromDirection.y * result.knockback;
    }
    
    // Mark target as hit by this attack
    attacker.attackTarget = target.id;
    
    return result;
  }

  static isPerfectBlockTiming(attacker, target) {
    // Perfect block requires very precise timing (within 50ms of impact)
    // For simplicity, we'll use a small window based on attack animation
    return attacker.stateTimer > 0.05 && attacker.stateTimer < 0.15;
  }

  static isBlackFlashTiming(target, currentTime) {
    // Black flash: first 100ms of combo window
    return target.comboTimer > 0.4; // Combo window is 500ms, so first 100ms is > 0.4
  }

  static resolveCombat(players, currentTime) {
    const events = [];
    
    // Reset attack targets at start of new attack phase
    players.forEach(player => {
      if (player.state === STATES.ATTACK_WINDUP) {
        player.attackTarget = null;
      }
    });
    
    // Check all attack interactions
    for (let i = 0; i < players.length; i++) {
      const attacker = players[i];
      
      if (attacker.state !== STATES.ATTACK_ACTIVE) continue;
      
      for (let j = 0; j < players.length; j++) {
        if (i === j) continue;
        
        const target = players[j];
        const result = this.processAttack(attacker, target, currentTime);
        
        if (result) {
          events.push(result);
        }
      }
    }
    
    return events;
  }

  static checkWinCondition(players) {
    const alivePlayers = players.filter(p => p.isAlive);
    
    if (alivePlayers.length <= 1) {
      return alivePlayers.length === 1 ? alivePlayers[0] : null;
    }
    
    return null;
  }
}

module.exports = Combat;
