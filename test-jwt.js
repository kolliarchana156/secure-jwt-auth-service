const jwt = require('jsonwebtoken');
const fs = require('fs');

const publicKey = fs.readFileSync('./keys/public.pem', 'utf8');

const testJwt = async () => {
    // We need a token. We can use the login endpoint or just mock one with the same logic if we want to check the utility, 
    // but better to check an actual token from the API.
    // verify-api.js already showed it works, but let's be 100% sure about the payload structure.

    const { signAccessToken } = require('./src/utils/jwtUtils');
    const token = signAccessToken({ username: 'testuser' });

    console.log('Decoding token...');
    const decoded = jwt.decode(token, { complete: true });
    console.log('Header:', decoded.header);
    console.log('Payload:', decoded.payload);

    try {
        jwt.verify(token, publicKey, { algorithms: ['RS256'] });
        console.log('Signature verified with public key!');
    } catch (e) {
        console.error('Signature verification failed:', e.message);
        process.exit(1);
    }

    const p = decoded.payload;
    const required = ['iss', 'sub', 'iat', 'exp', 'roles'];
    const missing = required.filter(f => !(f in p));

    if (missing.length > 0) {
        console.error('Missing claims:', missing);
        process.exit(1);
    }

    if (decoded.header.alg !== 'RS256') {
        console.error('Wrong algorithm:', decoded.header.alg);
        process.exit(1);
    }

    if (p.exp - p.iat !== 900) {
        console.error('Wrong expiration duration:', p.exp - p.iat);
        process.exit(1);
    }

    console.log('JWT Verification SUCCESS!');
};

testJwt();
