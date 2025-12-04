const db = require('../config/db');

class Config {
    static get() {
        const row = db.prepare('SELECT * FROM config WHERE id = 1').get();
        if (!row) return { time: 30, words: [], leaderboardLimit: 50, leaderboardType: 'unique' };
        
        return { 
            time: row.time, 
            words: JSON.parse(row.words),
            leaderboardLimit: row.leaderboardLimit || 50,
            leaderboardType: row.leaderboardType || 'unique'
        };
    }

    static update(time, wordsArray, limit, type) {
        return db.prepare('UPDATE config SET time = ?, words = ?, leaderboardLimit = ?, leaderboardType = ? WHERE id = 1')
          .run(time, JSON.stringify(wordsArray), limit, type);
    }
}

module.exports = Config;