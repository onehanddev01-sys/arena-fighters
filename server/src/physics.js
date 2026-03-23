// Physics and movement calculations
const SPEED = 200; // pixels per second
const ATTACK_RANGE = 60; // pixels

class Physics {
  static updateMovement(player, direction, deltaTime, bounds) {
    if (!player.isAlive || player.state === 'stunned' || player.state === 'guard_broken') {
      return;
    }
    
    // Only allow movement in IDLE or MOVING states
    if (player.state !== 'idle' && player.state !== 'moving') {
      return;
    }
    
    // Calculate velocity
    let vx = 0, vy = 0;
    if (direction.up) vy -= 1;
    if (direction.down) vy += 1;
    if (direction.left) vx -= 1;
    if (direction.right) vx += 1;
    
    // Normalize diagonal movement
    const magnitude = Math.sqrt(vx * vx + vy * vy);
    if (magnitude > 0) {
      vx /= magnitude;
      vy /= magnitude;
      
      // Update facing direction
      player.facing = Math.atan2(vy, vx);
      
      // Apply speed
      vx *= SPEED;
      vy *= SPEED;
      
      player.vx = vx;
      player.vy = vy;
      
      player.setState('moving');
    } else {
      player.vx = 0;
      player.vy = 0;
      player.setState('idle');
    }
    
    // Update position
    player.x += player.vx * deltaTime;
    player.y += player.vy * deltaTime;
    
    // Keep player in bounds
    player.x = Math.max(player.radius, Math.min(bounds.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(bounds.height - player.radius, player.y));
  }

  static checkCollision(player1, player2) {
    const dx = player1.x - player2.x;
    const dy = player1.y - player2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < (player1.radius + player2.radius);
  }

  static getDistance(player1, player2) {
    const dx = player1.x - player2.x;
    const dy = player1.y - player2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  static isInRange(attacker, target) {
    return this.getDistance(attacker, target) <= ATTACK_RANGE;
  }

  static getDirection(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) {
      return { x: 0, y: 0 };
    }
    
    return {
      x: dx / distance,
      y: dy / distance
    };
  }

  static resolveWallCollision(player, bounds) {
    // Check and resolve wall collisions
    let hitWall = false;
    
    if (player.x - player.radius < 0) {
      player.x = player.radius;
      player.knockbackVx = Math.abs(player.knockbackVx) * 0.5;
      hitWall = true;
    }
    if (player.x + player.radius > bounds.width) {
      player.x = bounds.width - player.radius;
      player.knockbackVx = -Math.abs(player.knockbackVx) * 0.5;
      hitWall = true;
    }
    if (player.y - player.radius < 0) {
      player.y = player.radius;
      player.knockbackVy = Math.abs(player.knockbackVy) * 0.5;
      hitWall = true;
    }
    if (player.y + player.radius > bounds.height) {
      player.y = bounds.height - player.radius;
      player.knockbackVy = -Math.abs(player.knockbackVy) * 0.5;
      hitWall = true;
    }
    
    return hitWall;
  }
}

module.exports = Physics;
