const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware to all routes
router.use(authMiddleware);

// 1. GET Profile Data
router.get('/profile', async (req, res) => {
    try {
        const userId = req.userId;
        const user = await User.findById(userId);
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. UPDATE Profile Data
router.put('/profile', async (req, res) => {
    try {
        const userId = req.userId;
        const { name, email, currency, notifications } = req.body;
        
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { name, email, currency, notifications, updatedAt: Date.now() },
            { returnDocument: 'after' }
        );
        
        res.json(updatedUser);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Change Password
router.put('/change-password', async (req, res) => {
    try {
        const userId = req.userId;
        const { password } = req.body;
        
        if (!password) {
            return res.status(400).json({ error: 'Password is required' });
        }

        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(password, 10);

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { password: hashedPassword, updatedAt: Date.now() },
            { returnDocument: 'after' }
        );

        res.json({ message: 'Password updated successfully', user: updatedUser });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const Transaction = require('../models/Transaction');

// 4. GET Behavioral Suggestions
router.get('/suggestions', async (req, res) => {
    try {
        const userId = req.userId;
        const now = new Date();
        const startOfToday = new Date(now.setHours(0,0,0,0));
        const startOfYesterday = new Date(new Date(startOfToday).setDate(startOfToday.getDate() - 1));

        const transactions = await Transaction.find({ userId });
        
        const todaySpend = transactions
            .filter(t => new Date(t.date) >= startOfToday && t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const yesterdaySpend = transactions
            .filter(t => new Date(t.date) >= startOfYesterday && new Date(t.date) < startOfToday && t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        let message = "";
        let status = "neutral";

        if (todaySpend === 0) {
            message = "Great! You haven't spent anything today. Keep up the savings! 💰";
            status = "positive";
        } else if (todaySpend > yesterdaySpend && yesterdaySpend > 0) {
            message = `Careful! You've spent ₹${todaySpend} today, which is more than yesterday. ⚠️`;
            status = "warning";
        } else if (todaySpend < yesterdaySpend) {
            message = "Good job! You are spending less today than you did yesterday. 📉";
            status = "positive";
        } else {
            message = "You're on track with your usual daily spending. ⚖️";
        }

        res.json({ message, todaySpend, status });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. GET Weekly Summary for Notifications
router.get('/weekly-report', async (req, res) => {
    try {
        const userId = req.userId;
        const now = new Date();
        const oneWeekAgo = new Date(new Date().setDate(now.getDate() - 7));
        const twoWeeksAgo = new Date(new Date().setDate(now.getDate() - 14));

        const transactions = await Transaction.find({ userId, type: 'expense' });

        const thisWeekTotal = transactions
            .filter(t => new Date(t.date) >= oneWeekAgo)
            .reduce((sum, t) => sum + t.amount, 0);

        const lastWeekTotal = transactions
            .filter(t => new Date(t.date) >= twoWeeksAgo && new Date(t.date) < oneWeekAgo)
            .reduce((sum, t) => sum + t.amount, 0);

        let reportMessage = "";
        let trend = "neutral";

        if (thisWeekTotal > lastWeekTotal && lastWeekTotal > 0) {
            const diff = (((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100).toFixed(0);
            reportMessage = `Weekly Alert: Your spending is up by ${diff}% compared to last week. Try to cut back! 🚩`;
            trend = "up";
        } else if (thisWeekTotal < lastWeekTotal) {
            const diff = (((lastWeekTotal - thisWeekTotal) / lastWeekTotal) * 100).toFixed(0);
            reportMessage = `Great Job! You spent ${diff}% less than last week. You're a savings pro! 🏆`;
            trend = "down";
        } else {
            reportMessage = "Your weekly spending is stable. Keep tracking to stay mindful! 📊";
        }

        res.json({ 
            message: reportMessage, 
            amount: thisWeekTotal,
            trend: trend 
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
