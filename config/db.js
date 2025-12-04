const Database = require('better-sqlite3');
const path = require('path');

// Connexion à la base de données
const db = new Database(path.join(__dirname, '../typerace.db'));

// Mode WAL pour performances
db.pragma('journal_mode = WAL');

// Initialisation des tables (Schéma complet définitif)
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        githubId TEXT UNIQUE,
        username TEXT,
        avatar TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        avatar TEXT,
        wpm INTEGER,
        raw INTEGER,
        acc INTEGER,
        consistency INTEGER,
        chars TEXT,
        mode TEXT,
        date DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS config (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        time INTEGER,
        words TEXT,
        leaderboardLimit INTEGER DEFAULT 50,    -- Limite du classement
        leaderboardType TEXT DEFAULT 'unique'   -- Type ('unique' ou 'all')
    );
`);

// Insertion de la configuration par défaut (seulement si la table est vide)
const row = db.prepare('SELECT count(*) as count FROM config').get();
if (row.count === 0) {
    console.log("⚙️ Initialisation de la configuration par défaut...");
    
    const defaultWords = ["code", "dev", "socket", "node", "securite", "refactor"];
    
    db.prepare(`
        INSERT INTO config (id, time, words, leaderboardLimit, leaderboardType) 
        VALUES (1, ?, ?, ?, ?)
    `).run(30, JSON.stringify(defaultWords), 50, 'unique');
}

module.exports = db;