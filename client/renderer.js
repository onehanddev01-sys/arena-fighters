// Canvas rendering engine
class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.gameState = null;
    this.combatEffects = [];
    this.particles = [];
  }

  reset() {
    this.combatEffects = [];
    this.particles = [];
  }

  update(gameState) {
    this.gameState = gameState;
  }

  render() {
    if (!this.gameState) return;
    
    // Clear canvas
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Draw grid background
    this.drawGrid();
    
    // Draw arena bounds
    this.drawArenaBounds();
    
    // Draw players
    this.drawPlayers();
    
    // Draw combat effects
    this.updateAndDrawEffects();
    
    // Draw particles
    this.updateAndDrawParticles();
    
    // Draw game state overlay
    if (!this.gameState.gameActive && this.gameState.resetTimer > 0) {
      this.drawResetTimer();
    }
  }

  drawGrid() {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    this.ctx.lineWidth = 1;
    
    const gridSize = 50;
    for (let x = 0; x <= this.canvas.width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    
    for (let y = 0; y <= this.canvas.height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }
  }

  drawArenaBounds() {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    this.ctx.lineWidth = 3;
    this.ctx.strokeRect(2, 2, this.canvas.width - 4, this.canvas.height - 4);
  }

  drawPlayers() {
    this.gameState.players.forEach(player => {
      if (!player.isAlive) return;
      
      this.ctx.save();
      
      // Draw player shadow
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      this.ctx.beginPath();
      this.ctx.ellipse(player.x, player.y + 5, player.radius * 0.8, player.radius * 0.4, 0, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Draw player body
      this.ctx.translate(player.x, player.y);
      this.ctx.rotate(player.facing);
      
      // Draw player circle with front/back distinction
      this.ctx.fillStyle = this.getPlayerColor(player);
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      this.ctx.lineWidth = 2;
      
      this.ctx.beginPath();
      this.ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      
      // Draw front/back indicator
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, player.radius, -Math.PI / 2, Math.PI / 2);
      this.ctx.fill();
      
      // Draw facing direction indicator
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(0, 0);
      this.ctx.lineTo(player.radius, 0);
      this.ctx.stroke();
      
      this.ctx.restore();
      
      // Draw player name
      this.ctx.fillStyle = 'white';
      this.ctx.font = '12px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(player.nickname, player.x, player.y - player.radius - 10);
      
      // Draw health bar
      this.drawHealthBar(player);
      
      // Draw state indicators
      this.drawStateIndicators(player);
    });
  }

  getPlayerColor(player) {
    const colors = [
      '#ef4444', // red
      '#3b82f6', // blue
      '#10b981', // green
      '#f59e0b'  // yellow
    ];
    
    const index = this.gameState.players.indexOf(player);
    return colors[index % colors.length];
  }

  drawHealthBar(player) {
    const barWidth = 40;
    const barHeight = 4;
    const barY = player.y + player.radius + 8;
    
    // Background
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(player.x - barWidth / 2, barY, barWidth, barHeight);
    
    // Health fill
    const healthPercent = player.health / 100;
    this.ctx.fillStyle = healthPercent > 0.3 ? '#10b981' : '#ef4444';
    this.ctx.fillRect(player.x - barWidth / 2, barY, barWidth * healthPercent, barHeight);
  }

  drawStateIndicators(player) {
    // Draw blocking indicator
    if (player.state === 'blocking') {
      this.ctx.strokeStyle = 'rgba(59, 130, 246, 0.8)';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(player.x, player.y, player.radius + 5, 0, Math.PI * 2);
      this.ctx.stroke();
    }
    
    // Draw attack indicator
    if (player.attackPhase === 'active') {
      this.ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(player.x, player.y, player.radius + 8, 0, Math.PI * 2);
      this.ctx.stroke();
    }
    
    // Draw stunned indicator
    if (player.state === 'stunned') {
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      this.ctx.font = '20px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('💫', player.x, player.y - player.radius - 20);
    }
  }

  showCombatEffect(event) {
    const target = this.gameState.players.find(p => p.id === event.target);
    if (!target) return;
    
    let effect = {
      x: target.x,
      y: target.y,
      timer: 1.0,
      type: event.type
    };
    
    switch (event.type) {
      case 'hit':
        effect.color = '#ef4444';
        effect.text = `${event.damage}`;
        break;
      case 'backstab':
        effect.color = '#a855f7';
        effect.text = `${event.damage} 💀`;
        break;
      case 'black_flash':
        effect.color = '#fbbf24';
        effect.text = `${event.damage} ⚡`;
        break;
      case 'blocked':
        effect.color = '#3b82f6';
        effect.text = 'BLOCK';
        break;
      case 'perfect_block':
        effect.color = '#10b981';
        effect.text = 'PARRY!';
        break;
    }
    
    this.combatEffects.push(effect);
    
    // Create particles
    this.createImpactParticles(target.x, target.y, effect.color);
  }

  createImpactParticles(x, y, color) {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 200,
        vy: (Math.random() - 0.5) * 200,
        life: 1.0,
        color: color,
        size: Math.random() * 3 + 1
      });
    }
  }

  updateAndDrawEffects() {
    this.combatEffects = this.combatEffects.filter(effect => {
      effect.timer -= 0.02;
      
      if (effect.timer <= 0) return false;
      
      // Draw floating text
      this.ctx.save();
      this.ctx.fillStyle = effect.color;
      this.ctx.font = 'bold 20px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.globalAlpha = effect.timer;
      this.ctx.fillText(effect.text, effect.x, effect.y - (1 - effect.timer) * 50);
      this.ctx.restore();
      
      return true;
    });
  }

  updateAndDrawParticles() {
    this.particles = this.particles.filter(particle => {
      particle.x += particle.vx * 0.016;
      particle.y += particle.vy * 0.016;
      particle.life -= 0.02;
      particle.vx *= 0.98;
      particle.vy *= 0.98;
      
      if (particle.life <= 0) return false;
      
      // Draw particle
      this.ctx.save();
      this.ctx.fillStyle = particle.color;
      this.ctx.globalAlpha = particle.life;
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
      
      return true;
    });
  }

  drawResetTimer() {
    const timer = Math.ceil(this.gameState.resetTimer);
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.ctx.fillStyle = 'white';
    this.ctx.font = 'bold 48px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(`Game Restarting in ${timer}...`, this.canvas.width / 2, this.canvas.height / 2);
  }
}
