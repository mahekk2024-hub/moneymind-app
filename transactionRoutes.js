const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const Budget = require('../models/Budget');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware to all routes
router.use(authMiddleware);

// =======================
// 1. ADD INCOME
// =======================
router.post("/income", async (req, res) => {
    try {
        const { amount, category, note, wallet } = req.body;
        const userId = req.userId;

        const transaction = new Transaction({
            type: "income",
            amount: Number(amount),
            category,
            note,
            walletId: wallet,
            userId
        });

        await transaction.save();

        // Increase wallet balance
        if (wallet) {
            await Wallet.findByIdAndUpdate(wallet, {
                $inc: { balance: Number(amount) }
            });
        }

        res.status(201).json(transaction);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =======================
// 2. ADD EXPENSE
// =======================
router.post("/expense", async (req, res) => {
    try {
        const { amount, category, note, wallet } = req.body;
        const userId = req.userId;

        const w = await Wallet.findById(wallet);
        if (!w) return res.status(404).json({ error: "Wallet not found" });

        if (Number(amount) > w.balance) {
            return res.status(400).json({ error: "Insufficient balance" });
        }

        const transaction = new Transaction({
            type: "expense",
            amount: Number(amount),
            category,
            note,
            walletId: wallet,
            userId
        });

        await transaction.save();

        // 1. Decrease wallet balance
        w.balance -= Number(amount);
        await w.save();

        // 2. UPDATE BUDGET LOGIC
        const updatedBudget = await Budget.findOneAndUpdate(
            { category: category, userId },
            { $inc: { spent: Number(amount) } },
            { returnDocument: 'after' }
        );

        let budgetExceeded = false;
        if (updatedBudget && updatedBudget.spent > updatedBudget.amount) {
            budgetExceeded = true;
        }

        res.status(201).json({ transaction, budgetExceeded });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =======================
// 3. TRANSFER
// =======================
router.post("/transfer", async (req, res) => {
    try {
        const { amount, fromAccount, toAccount, note } = req.body;
        const userId = req.userId;

        const transaction = new Transaction({
            type: "transfer",
            amount: Number(amount),
            fromAccount,
            toAccount,
            note,
            userId
        });

        const saved = await transaction.save();

        // Update both wallets
        if (fromAccount) {
            await Wallet.findByIdAndUpdate(fromAccount, {
                $inc: { balance: -Number(amount) }
            });
        }
        if (toAccount) {
            await Wallet.findByIdAndUpdate(toAccount, {
                $inc: { balance: Number(amount) }
            });
        }

        res.status(201).json(saved);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =======================
// 4. GET ALL TRANSACTIONS
// =======================
router.get('/', async (req, res) => {
    try {
        const userId = req.userId;
        const transactions = await Transaction.find({ userId })
            .sort({ date: -1, _id: -1 })
            .limit(20);
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =======================
// 5. SUMMARY (For Dashboard)
// =======================
router.get("/summary", async (req, res) => {
    try {
        const userId = req.userId;

        const income = await Transaction.aggregate([
            { $match: { type: "income", userId: new (require('mongoose')).Types.ObjectId(userId) } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);

        const expense = await Transaction.aggregate([
            { $match: { type: "expense", userId: new (require('mongoose')).Types.ObjectId(userId) } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);

        const totalIncome = income.length ? income[0].total : 0;
        const totalExpense = expense.length ? expense[0].total : 0;

        res.json({
            balance: totalIncome - totalExpense,
            totalIncome,
            totalExpense
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// =======================
// 6. DELETE TRANSACTION
// =======================
router.delete("/:id", async (req, res) => {
    try {
        await Transaction.findByIdAndDelete(req.params.id);
        res.json({ message: "Transaction deleted" });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});

module.exports = router;
