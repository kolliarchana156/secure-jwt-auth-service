const app = require('./app');
const { pool } = require('./config/db');

const PORT = process.env.API_PORT || 3000;

const startServer = async () => {
  try {
    // Check DB connection
    const client = await pool.connect();
    console.log('Connected to database');
    client.release();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to database', err);
    process.exit(1);
  }
};

startServer();
