const Config = require('../models/Config');
const Score = require('../models/Score');

exports.renderGame = (req, res) => {
    if (req.isAuthenticated) {
        const activeConfig = Config.get();
        res.render('game', { 
            title: "KPTypeRace",
            user: req.user,
            initialConfig: activeConfig 
        });
    } else {
        res.render('login', { title: "KPTypeRace" });
    }
};

exports.renderScoreboard = (req, res) => {
    // 1. Charger la config
    const config = Config.get();
    const limit = config.leaderboardLimit;
    const mode = config.leaderboardType;

    // 2. Demander les scores avec les bons paramètres
    let scores = Score.getTop(limit, mode);
    
    let userBest = null;
    let userInTop = false; // Renommé car ce n'est plus forcément "Top 10" mais "Top X"

    if (req.user) {
        userBest = Score.getUserBest(req.user.username);

        if (userBest) {
            scores = scores.map((score, index) => {
                const rank = index + 1;
                // Logique de détection (identique à avant)
                const isMyScore = (mode === 'unique') 
                    ? (score.username === req.user.username)
                    : (score.username === req.user.username && score.wpm === userBest.wpm && score.date === userBest.date);

                if (isMyScore) {
                    userInTop = true;
                    return { ...score, rank, isMine: true };
                }
                return { ...score, rank };
            });

            if (!userInTop) {
                const realRank = Score.getRank(userBest.wpm, mode);
                const myScoreRow = { ...userBest, rank: realRank, isMine: true, isSeparator: true };
                scores.push(myScoreRow);
            }
        } else {
             scores = scores.map((s, i) => ({ ...s, rank: i + 1 }));
        }
    } else {
        scores = scores.map((s, i) => ({ ...s, rank: i + 1 }));
    }

    res.render('scoreboard', { title: "Classement - KPTypeRace", scores, userBest, user: req.user });
};

exports.renderResult = (req, res) => {
    res.render('result', { 
        title: "Résultats - KPTypeRace", 
        user: req.user 
    });
};