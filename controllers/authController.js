// controllers/authController.js
const axios = require('axios');
const jwt = require('jsonwebtoken');
const db = require('../config/db'); // On assume que vous avez créé config/db.js comme demandé avant

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";

exports.githubLogin = (req, res) => {
    if(!process.env.GITHUB_CLIENT_ID) return res.send("ID GitHub Manquant dans .env");
    // Redirection standard OAuth 
    res.redirect(`https://github.com/login/oauth/authorize?client_id=${process.env.GITHUB_CLIENT_ID}&scope=read:user`);
};

exports.githubCallback = async (req, res) => {
    const code = req.query.code;
    if (!code) return res.redirect('/');

    try {
        // 1. Échange du code contre un token
        const tokenRes = await axios.post('https://github.com/login/oauth/access_token', {
            client_id: process.env.GITHUB_CLIENT_ID,
            client_secret: process.env.GITHUB_CLIENT_SECRET,
            code: code
        }, { headers: { Accept: 'application/json' } });

        // 2. Récupération des infos user GitHub
        const ghUser = (await axios.get('https://api.github.com/user', {
            headers: { Authorization: `Bearer ${tokenRes.data.access_token}` }
        })).data;

        // 3. Sauvegarde ou Mise à jour en DB (Upsert) 
        const stmt = db.prepare(`
            INSERT INTO users (githubId, username, avatar) VALUES (?, ?, ?)
            ON CONFLICT(githubId) DO UPDATE SET username=excluded.username, avatar=excluded.avatar
        `);
        stmt.run(ghUser.id.toString(), ghUser.login, ghUser.avatar_url);

        // 4. Création du cookie JWT
        const payload = { githubId: ghUser.id.toString(), username: ghUser.login, avatar: ghUser.avatar_url };
        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
        
        res.cookie('auth_token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
        res.redirect('/');

    } catch (err) {
        console.error("Auth Error:", err.message);
        res.redirect('/');
    }
};

exports.logout = (req, res) => {
    res.clearCookie('auth_token');
    res.redirect('/');
};

exports.devLogin = (req, res) => {
    // Création d'un user fictif pour tester sans GitHub
    const user = { githubId: '999', username: 'DevUser', avatar: 'https://github.com/identicons/dev.png' };
    const token = jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('auth_token', token, { httpOnly: true });
    res.redirect('/');
};