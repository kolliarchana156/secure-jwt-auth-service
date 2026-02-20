const http = require('http');

const API_URL = 'http://127.0.0.1:3000';

const request = (method, path, body) => {
    return new Promise((resolve, reject) => {
        const req = http.request(`${API_URL}${path}`, { method, headers: { 'Content-Type': 'application/json' } }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
        });
        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
};

const testRateLimit = async () => {
    console.log('Testing Rate Limit (5 requests per minute)...');
    for (let i = 1; i <= 6; i++) {
        const res = await request('POST', '/auth/login', { username: 'test', password: 'wrongpassword' });
        console.log(`Request ${i}: Status ${res.status}`);
        if (i === 6) {
            if (res.status === 429) {
                console.log('SUCCESS: 6th request correctly rate limited (429)');
                console.log('Headers:', {
                    'x-ratelimit-limit': res.headers['x-ratelimit-limit'],
                    'x-ratelimit-remaining': res.headers['x-ratelimit-remaining'],
                    'retry-after': res.headers['retry-after']
                });
            } else {
                console.log('FAILED: 6th request was NOT rate limited');
                process.exit(1);
            }
        }
    }
};

testRateLimit();
