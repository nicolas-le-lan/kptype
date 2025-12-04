const express = require('express');
const { engine } = require('express-handlebars');
const path = require('path');
const cookieParser = require('cookie-parser');

// --- Imports Locaux ---
const securitySetup = require('./middleware/security'); // Configuration Helmet + RateLimit
const { checkAuth } = require('./middleware/auth');     // Middleware d'authentification JWT

// --- Imports des Routes ---
const gameRoutes = require('./routes/game');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

// --- Initialisation ---
const app = express();

// 1. Configuration du Moteur de Vue (Handlebars)
app.engine('hbs', engine({ 
    extname: '.hbs', 
    defaultLayout: 'main',
    partialsDir: path.join(__dirname, 'views/partials'),
    helpers: {
        // Incrémente un index (utile pour les classements 0-indexés)
        inc: (val) => parseInt(val) + 1,
        
        // Vérifie si un username est dans la liste des admins définie dans .env
        isAdmin: (username) => (process.env.ADMIN_USERNAMES || "").split(',').includes(username),
        
        // Formate une date en format français lisible
        formatDate: (date) => new Date(date).toLocaleDateString('fr-FR') + ' ' + new Date(date).toLocaleTimeString('fr-FR'),
        
        // Permet de passer des objets JS au client proprement (évite [object Object])
        json: (context) => JSON.stringify(context),

        // Comparateurs basiques
        eq: (a, b) => a === b,
        lt: (a, b) => a < b,
        lte: (a, b) => a <= b
    }
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// 2. Middlewares Standards
// Servir les fichiers statiques (CSS, JS client, Images)
app.use(express.static(path.join(__dirname, 'public')));

// Parser les corps de requêtes (JSON et URL-encoded)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Parser les cookies (nécessaire pour lire le token JWT)
app.use(cookieParser());

// 3. Sécurité
// Applique Helmet (headers HTTP sécurisés) et Rate Limiting (anti-spam)
securitySetup(app);

// 4. Authentification Globale
// Vérifie le token sur chaque requête pour remplir req.user (ne bloque pas l'accès)
app.use(checkAuth);

// 5. Montage des Routes
app.use('/', gameRoutes);      // Routes publiques (Jeu, Scoreboard, Résultat)
app.use('/auth', authRoutes);  // Routes d'authentification (GitHub, Logout)
app.use('/admin', adminRoutes);// Routes d'administration (Panel, API Config)

// 6. Gestion 404 (Optionnel mais recommandé)
app.use((req, res) => {
    res.status(404).redirect('/');
});

module.exports = app;