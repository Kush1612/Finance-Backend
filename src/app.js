const express = require('express');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const authRoutes      = require('./routes/auth');
const userRoutes      = require('./routes/users');
const recordRoutes    = require('./routes/records');
const dashboardRoutes = require('./routes/dashboard');

const app = express();

app.use(express.json());

// Health
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Routes
app.use('/auth',      authRoutes);
app.use('/users',     userRoutes);
app.use('/records',   recordRoutes);
app.use('/dashboard', dashboardRoutes);


app.use(notFound);
app.use(errorHandler);

module.exports = app;
