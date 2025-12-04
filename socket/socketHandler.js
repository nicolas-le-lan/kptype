const Config = require('../models/Config');
const Score = require('../models/Score');

module.exports = (io) => {
    const activePlayers = new Map();

    io.on('connection', (socket) => {
        // Initialisation joueur
        activePlayers.set(socket.id, {
            username: socket.user.username,
            startTime: 0,
            wordIndex: 0,
            correctChars: 0,
            wpm: 0,
            finished: false
        });
        
        // Envoi config actuelle
        socket.emit('gameConfig', Config.get());

        socket.on('startGame', () => {
            const p = activePlayers.get(socket.id);
            if(p) p.startTime = Date.now();
        });

        socket.on('validateWord', (data) => {
            const p = activePlayers.get(socket.id);
            if (!p || p.finished) return;

            const config = Config.get();
            const currentTarget = config.words[p.wordIndex];
            
            // Sécurité : Validation type
            if (data && data.typedWord === currentTarget) {
                p.wordIndex++;
                p.correctChars += currentTarget.length + 1;
                
                const elapsedMin = ((Date.now() - p.startTime) / 1000) / 60;
                p.wpm = elapsedMin > 0 ? Math.round((p.correctChars / 5) / elapsedMin) : 0;

                if (p.wordIndex >= config.words.length) {
                    socket.emit('requestFinalStats');
                }
            }
            socket.emit('serverUpdate', { wpm: p.wpm });
        });

        socket.on('gameFinished', (stats) => {
            const p = activePlayers.get(socket.id);
            if(!p || p.finished) return;
            p.finished = true;

            const config = Config.get();
            
            // Sécurité : On force le typage des données reçues du client
            const safeStats = {
                username: p.username,
                avatar: socket.user.avatar,
                wpm: Number(stats.wpm) || 0,
                raw: Number(stats.raw) || 0,
                acc: Number(stats.acc) || 0,
                consistency: Number(stats.consistency) || 0,
                chars: String(stats.chars).substring(0, 30), // Limite longueur
                mode: `time ${config.time}`
            };

            try {
                const result = Score.create(safeStats);
                socket.emit('gameOver', { ...safeStats, date: result.date });
                activePlayers.delete(socket.id);
            } catch (e) {
                console.error("Erreur sauvegarde score", e);
            }
        });

        socket.on('disconnect', () => activePlayers.delete(socket.id));
    });
};