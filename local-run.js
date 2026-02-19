require('dotenv').config();
process.env.DATABASE_URL = process.env.DATABASE_URL.replace('@db:', '@localhost:');
const app = require('./src/app');
const { pool } = require('./src/config/db');

const PORT = process.env.API_PORT || 3000;

const startServer = async () => {
    try {
        console.log('Connecting to database...');
        const client = await pool.connect();
        console.log('Connected to database');
        client.release();

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (err) {
        console.error('Failed to connect to database', err);
        process.exit(1);
    }
};

startServer();
