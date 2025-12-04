const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Protection contre le spam de requêtes
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // Limite chaque IP à 100 requêtes par fenêtre
});

module.exports = (app) => {
    // Configuration des headers de sécurité HTTP
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://cdnjs.cloudflare.com"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
                imgSrc: ["'self'", "data:", "https://avatars.githubusercontent.com"],
                connectSrc: ["'self'", "ws:", "wss:"] // Important pour Socket.io
            }
        }
    }));
    app.use(limiter);
};