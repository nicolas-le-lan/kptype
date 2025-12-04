const db = require('../config/db');

class Score {
    static create(data) {
        const stmt = db.prepare(`INSERT INTO scores (username, avatar, wpm, raw, acc, consistency, chars, mode) VALUES (@username, @avatar, @wpm, @raw, @acc, @consistency, @chars, @mode)`);
        const info = stmt.run(data);
        return db.prepare('SELECT date FROM scores WHERE id = ?').get(info.lastInsertRowid);
    }

    static getUserBest(username) {
        return db.prepare('SELECT * FROM scores WHERE username = ? ORDER BY wpm DESC LIMIT 1').get(username);
    }

    // --- MODIFIÉ : Prend en compte le Type et la Limite ---
    static getTop(limit = 50, type = 'unique') {
        if (type === 'unique') {
            // Mode Compétitif : 1 joueur = 1 score
            return db.prepare(`
                SELECT * FROM scores 
                GROUP BY username 
                HAVING wpm = MAX(wpm)
                ORDER BY wpm DESC 
                LIMIT ?
            `).all(limit);
        } else {
            // Mode Historique : Toutes les parties
            return db.prepare(`
                SELECT * FROM scores 
                ORDER BY wpm DESC 
                LIMIT ?
            `).all(limit);
        }
    }

    static getRank(wpm, type = 'unique') {
        if (type === 'unique') {
            const row = db.prepare(`SELECT COUNT(*) as count FROM (SELECT MAX(wpm) as best_wpm FROM scores GROUP BY username) WHERE best_wpm > ?`).get(wpm);
            return row.count + 1;
        } else {
            const row = db.prepare('SELECT COUNT(*) as count FROM scores WHERE wpm > ?').get(wpm);
            return row.count + 1;
        }
    }
    
    static deleteAll() {
        return db.prepare('DELETE FROM scores').run();
    }
}

module.exports = Score;