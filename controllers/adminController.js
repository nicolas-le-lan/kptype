const Config = require('../models/Config');
const Score = require('../models/Score');

exports.renderAdmin = (req, res) => {
    if (!req.isAuthenticated || !req.isAdmin) return res.redirect('/');
    const config = Config.get();
    res.render('admin', { 
        title: "Admin - KPTypeRace", 
        user: req.user, 
        config, 
        wordsString: config.words.join(" ") 
    });
};

exports.updateConfig = (req, res) => {
    // On récupère les nouveaux champs
    const { time, words, leaderboardLimit, leaderboardType } = req.body; 
    
    let cleanWords = [];
    if (words && typeof words === 'string') {
        // CORRECTION :
        // On liste explicitement les accents français (minuscules et majuscules)
        // et la ponctuation autorisée.
        cleanWords = words
            .replace(/[^a-zA-Z0-9\s\-_.,!?'’àâäéèêëîïôöùûüçÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ]/g, "") 
            .split(/\s+/)
            .filter(w => w.length > 0);
    }
    const newTime = parseInt(time) || 30;
    
    // Validation
    const newLimit = parseInt(leaderboardLimit) || 50;
    const newType = (leaderboardType === 'all') ? 'all' : 'unique';

    // Mise à jour
    Config.update(newTime, cleanWords, newLimit, newType);
    
    req.app.get('io').emit('gameConfig', { time: newTime, words: cleanWords });
    res.json({ success: true });
};

exports.resetLeaderboard = (req, res) => {
    Score.deleteAll();
    req.app.get('io').emit('updateLeaderboard', []);
    res.json({ success: true });
};