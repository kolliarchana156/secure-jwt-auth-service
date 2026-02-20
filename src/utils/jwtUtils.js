const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const privateKeyPath = process.env.JWT_PRIVATE_KEY_PATH || path.join(__dirname, '../../keys/private.pem');
const publicKeyPath = process.env.JWT_PUBLIC_KEY_PATH || path.join(__dirname, '../../keys/public.pem');

let privateKey, publicKey;

try {
    privateKey = fs.readFileSync(path.resolve(privateKeyPath), 'utf8');
    publicKey = fs.readFileSync(path.resolve(publicKeyPath), 'utf8');
} catch (error) {
    console.error("Error reading keys:", error);
    // In production, this should probably crash the app if keys are missing
}

const signAccessToken = (user) => {
    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + 900; // 15 minutes

    const payload = {
        iss: 'secure-jwt-auth-service', // Issuer
        sub: user.username, // Subject
        iat: iat,
        exp: exp,
        roles: ['user'], // Roles (hardcoded for this task)
    };

    return jwt.sign(payload, privateKey, {
        algorithm: 'RS256'
    });
};

const verifyAccessToken = (token) => {
    try {
        return jwt.verify(token, publicKey, { algorithms: ['RS256'] });
    } catch (error) {
        throw error;
    }
};

const decodeToken = (token) => {
    return jwt.decode(token);
}

module.exports = {
    signAccessToken,
    verifyAccessToken,
    decodeToken,
    publicKey // Export public key for verification endpoint if needed
};
