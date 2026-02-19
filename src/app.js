const express = require('express');
const authRoutes = require('./api/authRoutes');
const apiRoutes = require('./api/apiRoutes');

const app = express();

app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);

// Health check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'healthy' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'internal_server_error', message: 'Something went wrong!' });
});

module.exports = app;
