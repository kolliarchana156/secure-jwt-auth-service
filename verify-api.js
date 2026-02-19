const http = require('http');
const crypto = require('crypto');

const API_URL = 'http://localhost:3000';
const USERNAME = `user_${Date.now()}`;
const EMAIL = `user_${Date.now()}@example.com`;
const PASSWORD = 'Password123!';

const request = (method, path, body, headers = {}) => {
    return new Promise((resolve, reject) => {
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(`${API_URL}${path}`, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve({ status: res.statusCode, body: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });

        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
};

const run = async () => {
    try {
        console.log('0. Checking Health...');
        const health = await request('GET', '/health');
        console.log('Health:', health.status, health.body);
        if (health.status !== 200) throw new Error('Health check failed');

        console.log('1. Registering...');
        const reg = await request('POST', '/auth/register', { username: USERNAME, email: EMAIL, password: PASSWORD });
        console.log('Register:', reg.status, reg.body);
        if (reg.status !== 201) throw new Error('Registration failed');

        console.log('2. Logging in...');
        const login = await request('POST', '/auth/login', { username: USERNAME, password: PASSWORD });
        console.log('Login:', login.status);
        if (login.status !== 200) throw new Error('Login failed');
        const { access_token, refresh_token } = login.body;

        console.log('3. Accessing Profile...');
        const profile = await request('GET', '/api/profile', null, { 'Authorization': `Bearer ${access_token}` });
        console.log('Profile:', profile.status, profile.body);
        if (profile.status !== 200) throw new Error('Profile access failed');

        console.log('4. Refreshing Token...');
        const refresh = await request('POST', '/auth/refresh', { refresh_token });
        console.log('Refresh:', refresh.status);
        if (refresh.status !== 200) throw new Error('Refresh failed');
        const new_access_token = refresh.body.access_token;

        console.log('5. Verify Token...');
        const verify = await request('GET', `/api/verify-token?token=${new_access_token}`);
        console.log('Verify:', verify.status, verify.body);
        if (verify.status !== 200 || !verify.body.valid) throw new Error('Verification failed');

        console.log('6. Logout...');
        const logout = await request('POST', '/auth/logout', { refresh_token });
        console.log('Logout:', logout.status);
        if (logout.status !== 204) throw new Error('Logout failed');

        console.log('SUCCESS! All checks passed.');
    } catch (error) {
        console.error('FAILED:', error.message);
        process.exit(1);
    }
};

run();
