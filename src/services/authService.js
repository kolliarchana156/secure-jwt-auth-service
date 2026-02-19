const { pool } = require('../config/db');
const { hashPassword, comparePassword } = require('../utils/hashUtils');
const { signAccessToken } = require('../utils/jwtUtils');
const crypto = require('crypto');

class AuthService {
    async register(username, email, password) {
        // Validate password strength (basic check as per requirements)
        // At least 8 chars, 1 number, 1 special char
        const passwordRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/;
        if (!passwordRegex.test(password)) {
            throw new Error('Password must be at least 8 characters long and include at least one number and one special character.');
        }

        const hashedPassword = await hashPassword(password);

        try {
            const result = await pool.query(
                'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username',
                [username, email, hashedPassword]
            );
            return result.rows[0];
        } catch (error) {
            if (error.code === '23505') { // Unique violation
                throw new Error('Username or email already exists.');
            }
            throw error;
        }
    }

    async login(username, password) {
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        const user = result.rows[0];

        if (!user) {
            throw new Error('Invalid username or password.');
        }

        const isMatch = await comparePassword(password, user.password_hash);
        if (!isMatch) {
            throw new Error('Invalid username or password.');
        }

        const accessToken = signAccessToken(user);
        const refreshToken = crypto.randomBytes(64).toString('hex');
        // Refresh token valid for 7 days
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await pool.query(
            'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
            [user.id, refreshToken, expiresAt]
        );

        return {
            token_type: 'Bearer',
            access_token: accessToken,
            expires_in: 900,
            refresh_token: refreshToken
        };
    }

    async refreshToken(refreshToken) {
        const result = await pool.query('SELECT * FROM refresh_tokens WHERE token = $1', [refreshToken]);
        const tokenRecord = result.rows[0];

        if (!tokenRecord) {
            throw new Error('Refresh token is invalid, expired, or revoked.');
        }

        if (new Date() > new Date(tokenRecord.expires_at)) {
            // Optionally delete expired token
            await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
            throw new Error('Refresh token is invalid, expired, or revoked.');
        }

        // Get user details
        const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [tokenRecord.user_id]);
        const user = userResult.rows[0];

        if (!user) {
            throw new Error('User not found.');
        }

        // Generate new access token
        const accessToken = signAccessToken(user);

        // Optional: Rotate refresh token (Generate new one, delete old one)
        // Requirement says "Refresh tokens... must be valid for 7 days". It doesn't explicitly strict rotation, but "Refresh Token Rotation" is mentioned in Implementation Guidelines "consider implementing...". 
        // For simplicity and strict adherence to the "Success Response" of /auth/refresh which only returns access_token and expires_in (and not a new refresh token), 
        // I will NOT rotate the refresh token here, ensuring it stays valid for 7 days as requested in req #9. 
        // Note: The /auth/refresh response structure in requirement #9 only lists access_token and expires_in.

        return {
            token_type: 'Bearer',
            access_token: accessToken,
            expires_in: 900
        };
    }

    async logout(refreshToken) {
        await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    }
}

module.exports = new AuthService();
