const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";
const ADMINS = (process.env.ADMIN_USERNAMES || "admin").split(',');

// Pour les routes Express
exports.checkAuth = (req, res, next) => {
    const token = req.cookies.auth_token;
    req.isAuthenticated = false;
    req.user = null;
    
    if (token) {
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            req.isAuthenticated = true;
            req.user = decoded;
            req.isAdmin = ADMINS.includes(decoded.username);
        } catch (e) { res.clearCookie('auth_token'); }
    }
    next();
};

exports.requireAuth = (req, res, next) => {
    if (!req.isAuthenticated) return res.redirect('/');
    next();
};

exports.requireAdminApi = (req, res, next) => {
    if (!req.isAuthenticated || !req.isAdmin) return res.status(403).json({ error: "Interdit" });
    next();
};

// Pour Socket.io
exports.socketAuth = (socket, next) => {
    const cookieStr = socket.request.headers.cookie;
    if (!cookieStr) return next(new Error('Auth required'));
    
    const cookies = Object.fromEntries(cookieStr.split('; ').map(c => c.split('=')));
    const token = cookies['auth_token'];

    if (!token) return next(new Error('Auth required'));

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return next(new Error('Invalid token'));
        socket.user = decoded;
        next();
    });
};