const express = require('express');
const router = express.Router();
const Budget = require('../models/Budget');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Get all budgets for user
router.get('/', async (req, res) => {
    try {
        const userId = req.userId;
        const budgets = await Budget.find({ userId });
        res.json(budgets);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create or Update budget
router.post('/', async (req, res) => {
    try {
        const { category, amount } = req.body;
        const userId = req.userId;

        const budget = await Budget.findOneAndUpdate(
            { category: category, userId },
            { amount: amount, spent: 0 },
            { upsert: true, returnDocument: 'after' }
        );
        res.json(budget);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete budget
router.delete('/:id', async (req, res) => {
    try {
        const userId = req.userId;
        const deleted = await Budget.findOneAndDelete({ _id: req.params.id, userId });
        if (!deleted) return res.status(404).json({ message: "Budget not found" });
        res.json({ message: "Budget deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
