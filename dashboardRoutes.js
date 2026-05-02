const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware
router.use(authMiddleware);

// GET simplified dashboard
router.get('/', async (req, res) => {
    try {
        const userId = req.userId;

        // Fetch all transactions for this user to calculate totals
        const transactions = await Transaction.find({ userId }).sort({ date: -1 });

        let totalIncome = 0;
        let totalExpense = 0;
        let categories = {};

        transactions.forEach(t => {
            const amt = Number(t.amount) || 0;
            if (t.type === 'income') {
                totalIncome += amt;
            } else if (t.type === 'expense') {
                totalExpense += amt;
                if (t.category) {
                    categories[t.category] = (categories[t.category] || 0) + amt;
                }
            }
        });

        const balance = totalIncome - totalExpense;
        const recentTransactions = transactions.slice(0, 5);

        res.json({
            totalIncome,
            totalExpense,
            balance,
            recentTransactions,
            topCategories: categories
        });

    } catch (err) {
        console.error("Dashboard Error:", err);
        res.status(500).json({ error: "Failed to load dashboard data" });
    }
});

module.exports = router;
