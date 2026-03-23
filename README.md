# Arena Fighter - Real-time Multiplayer Battle Game

A fast-paced multiplayer arena fighting game built with Node.js, WebSockets, and HTML5 Canvas. Players battle in real-time with attacks, blocks, combos, and special moves.

## 🎮 Game Features

### Core Mechanics
- **Real-time multiplayer** with server authority architecture
- **Circular characters** with front/back sides for tactical gameplay
- **Attack system** with windup, active, and recovery phases
- **Block & parry system** with stamina management
- **Combo system** with timing-based "Black Flash" attacks
- **Backstab mechanics** for positioning-based gameplay
- **Knockback physics** with wall collision detection

### Room System
- **Lobby system** with room creation and joining
- **4-letter room codes** for easy sharing
- **2-4 players** per room
- **Host controls** for starting games
- **Real-time player list** updates

### Controls
| Key | Action |
|-----|--------|
| WASD / Arrow Keys | Move |
| Space | Attack |
| Shift | Block (hold) |

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd arena-fighter

# Install dependencies
npm install

# Start development server
npm run dev
```

The game will be available at `http://localhost:3000`

### Production Deployment
```bash
# Build and start production server
npm start
```

## ☁️ Deployment

### Backend (Railway/Render/Fly.io)
1. Set environment variable `NODE_ENV=production`
2. Set `PORT` (Railway/Render handle this automatically)
3. Deploy the repository

### Frontend (Vercel)
1. Deploy the `/client` folder to Vercel
2. Set environment variable `SERVER_URL` to your backend URL

### Environment Variables
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)
- `SERVER_URL` - Backend URL for client (optional, defaults to same origin)

## 🏗️ Architecture

### Backend (Node.js + Socket.IO)
- **Server Authority Model** - All game logic processed server-side
- **60 FPS Game Loop** - Fixed tick rate per room
- **Room Management** - Isolated game instances
- **State Machine** - Enforced player states and transitions
- **Combat System** - Server-side hit detection and damage calculation

### Frontend (Vanilla JS + Canvas)
- **Client-side Prediction** - Responsive input handling
- **Interpolated Rendering** - Smooth animations
- **Real-time Updates** - 20Hz state synchronization
- **Visual Effects** - Combat particles and UI feedback

## 📁 Project Structure

```
arena-fighter/
├── server/
│   ├── index.js              # Main server entry point
│   └── src/
│       ├── gameLoop.js       # Per-room game loop (60 FPS)
│       ├── playerState.js    # Player state machine
│       ├── physics.js        # Movement and collision
│       ├── combat.js         # Combat resolution
│       └── network.js       # Socket and room management
├── client/
│   ├── index.html            # Game UI and lobby
│   ├── game.js               # Main client logic
│   ├── renderer.js           # Canvas rendering
│   └── input.js              # Keyboard input handler
├── package.json
├── README.md
└── .gitignore
```

## ⚖️ Game Balance

### Combat Values
- **Damage**: Normal 15, Backstab 20, Black Flash 35, Blocked 5
- **Stun**: Normal 500ms, Perfect 800ms, Guard Break 1000ms
- **Knockback**: Normal 300px/s, Perfect 500px/s, Backstab 400px/s
- **Speed**: 200px/s movement
- **Attack Range**: 60px
- **Room Size**: 800x600px

### Timing Windows
- **Attack Windup**: 200ms
- **Attack Active**: 100ms
- **Attack Recovery**: 400ms
- **Combo Window**: 500ms
- **Black Flash Timing**: First 100ms of combo window

## 🔧 Development

### Adding New Features
1. **Server-side logic** - Add to appropriate file in `/server/src/`
2. **Client-side rendering** - Update `renderer.js`
3. **Network events** - Add to `network.js` and `game.js`
4. **Input handling** - Update `input.js`

### Testing
- Test multiplayer with multiple browser tabs
- Verify server authority by checking network tab
- Test edge cases (disconnections, lag, etc.)

## 🛡️ Anti-Cheat

- **Server Authority** - All game state calculated server-side
- **Input Validation** - Rate limiting and state validation
- **Position Verification** - Server validates all movement
- **Combat Resolution** - Server-side hit detection only

## 📄 License

MIT License - feel free to use for learning and development

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 🐛 Troubleshooting

### Common Issues
- **CORS errors** - Check environment variables
- **Connection issues** - Verify Socket.IO configuration
- **Lag** - Check network tab for WebSocket connection
- **Deployment** - Ensure PORT environment variable is set

### Debug Mode
Add `DEBUG=*` environment variable for detailed logging:

```bash
DEBUG=* npm start
```
