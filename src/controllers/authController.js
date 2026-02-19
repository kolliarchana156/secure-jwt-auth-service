const authService = require('../services/authService');
const { verifyAccessToken, decodeToken } = require('../utils/jwtUtils');

class AuthController {
    async register(req, res) {
        try {
            const { username, email, password } = req.body;
            if (!username || !email || !password) {
                return res.status(400).json({ error: 'bad_request', message: 'Missing required fields' });
            }
            const user = await authService.register(username, email, password);
            res.status(201).json({
                id: user.id,
                username: user.username,
                message: "User registered successfully"
            });
        } catch (error) {
            if (error.message === 'Username or email already exists.') {
                return res.status(409).json({ error: 'conflict', message: error.message });
            }
            if (error.message.includes('Password must be')) {
                return res.status(400).json({ error: 'bad_request', message: error.message });
            }
            console.error(error);
            res.status(500).json({ error: 'internal_server_error', message: 'An error occurred during registration.' });
        }
    }

    async login(req, res) {
        try {
            const { username, password } = req.body;
            if (!username || !password) {
                return res.status(400).json({ error: 'bad_request', message: 'Missing username or password' });
            }
            const tokens = await authService.login(username, password);
            res.status(200).json(tokens);
        } catch (error) {
            if (error.message === 'Invalid username or password.') {
                return res.status(401).json({ error: 'unauthorized', message: error.message });
            }
            console.error(error);
            res.status(500).json({ error: 'internal_server_error', message: 'An error occurred during login.' });
        }
    }

    async refresh(req, res) {
        try {
            const { refresh_token } = req.body;
            if (!refresh_token) {
                return res.status(400).json({ error: 'bad_request', message: 'Missing refresh token' });
            }
            const tokens = await authService.refreshToken(refresh_token);
            res.status(200).json(tokens);
        } catch (error) {
            // "401 Unauthorized: Refresh token is invalid, expired, or revoked."
            return res.status(401).json({ error: 'unauthorized', message: 'Refresh token is invalid, expired, or revoked.' });
        }
    }

    async logout(req, res) {
        try {
            const { refresh_token } = req.body;
            if (refresh_token) {
                await authService.logout(refresh_token);
            }
            // "Success Response (204 No Content)"
            res.status(204).send();
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'internal_server_error', message: 'An error occurred during logout.' });
        }
    }

    async getProfile(req, res) {
        // req.user is set by authenticateToken middleware
        // But we might want to fetch fresh data from DB? The requirement just says return id, username, email, roles.
        // The token has sub (username). We can query DB or just return from token if it had all info.
        // Token only has sub (username) and roles. It doesn't have ID or Email (usually).
        // Let's fetch from DB to be safe and complete.
        try {
            const { pool } = require('../config/db');
            const result = await pool.query('SELECT id, username, email FROM users WHERE username = $1', [req.user.sub]); // user.sub is username
            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'not_found', message: 'User not found' });
            }
            const user = result.rows[0];
            res.status(200).json({
                id: user.id,
                username: user.username,
                email: user.email,
                roles: req.user.roles || ['user']
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'internal_server_error', message: 'Failed to fetch profile' });
        }
    }

    verifyToken(req, res) {
        const { token } = req.query;
        if (!token) {
            return res.status(400).json({ error: 'bad_request', message: 'Token query parameter is required' });
        }

        try {
            const claims = verifyAccessToken(token);
            res.status(200).json({
                valid: true,
                claims: claims
            });
        } catch (error) {
            // If invalid, return 200 with valid: false
            res.status(200).json({
                valid: false,
                reason: error.message
            });
        }
    }
}

module.exports = new AuthController();
