const { verifyAccessToken } = require('../utils/jwtUtils');

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ error: 'unauthorized', message: 'No token provided.' });
    }

    try {
        const user = verifyAccessToken(token);
        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'token_expired', message: 'Access token has expired.' });
        }
        return res.status(401).json({ error: 'unauthorized', message: 'Invalid token.' });
    }
};

module.exports = authenticateToken;
