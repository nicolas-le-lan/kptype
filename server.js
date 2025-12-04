require('dotenv').config();
const http = require('http');
const socketIo = require('socket.io');
const app = require('./app');
const socketHandler = require('./socket/socketHandler');
const { socketAuth } = require('./middleware/auth');

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);
const io = socketIo(server);

// Partage de l'instance IO avec Express (pour l'admin controller)
app.set('io', io);

// Middleware Auth pour Socket
io.use(socketAuth);

// Lancement logique Socket
socketHandler(io);

server.listen(PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${PORT}`);
});