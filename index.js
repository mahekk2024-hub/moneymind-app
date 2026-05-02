const cors = require('cors');
app.use(cors()); // This allows your phone to talk to your laptop

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

// Route Imports
const transactionRoutes = require('./routes/transactionRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const walletRoutes = require('./routes/walletRoutes');
const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = 3000;

// MIDDLEWARE

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serves your HTML/CSS/JS files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// API ROUTES
app.use('/api/transactions', transactionRoutes)
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/users', userRoutes);
app.use('/api/auth', authRoutes);

// Root test route
app.get('/status', (req, res) => {
    res.send('Moneymind Backend is Running');
});

// JSON body parse error handler
app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON payload' });
    }
    next(err);
});

const budgetRoutes = require('./routes/budgetRoutes');
app.use('/api/budgets', budgetRoutes);

// DATABASE & SERVER START
mongoose.connect('mongodb://127.0.0.1:27017/moneymind')
.then(() => {
    console.log('MongoDB Connected');
    // We only start the server once the DB is ready
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on http://10.62.254.115:${PORT}`);
    });
})
.catch((error) => {
    console.log('MongoDB Connection Error:', error);
});
