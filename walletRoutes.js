const express = require('express');
const router = express.Router();
const Wallet = require('../models/Wallet');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware to all routes
router.use(authMiddleware);

// =======================
// 1. INIT DEFAULT WALLETS
// =======================
router.post('/init', async (req, res) => {
    try {
        const userId = req.userId;
        const defaults = [
            { name: "Cash", color: "#00c896" },
            { name: "UPI", color: "#ff4d6d" },
            { name: "Bank Account", color: "#2575fc" }
        ];

        for (let w of defaults) {
            // Check if wallet already exists by name and userId
            const exists = await Wallet.findOne({ name: w.name, userId });
            if (!exists) {
                await Wallet.create({
                    name: w.name,
                    balance: 0,
                    color: w.color,
                    userId
                });
            }
        }
        res.json({ message: "Default wallets initialized successfully" });
    } catch (err) {
        res.status(500).json({ error: "Initialization failed", details: err.message });
    }
});

// =======================
// 2. GET ALL WALLETS
// =======================
router.get('/', async (req, res) => {
    try {
        const userId = req.userId;
        const wallets = await Wallet.find({ userId }).sort({ createdAt: -1 });
        res.json(wallets);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch wallets" });
    }
});

// =======================
// 3. CREATE NEW WALLET
// =======================
router.post('/', async (req, res) => {
    try {
        const { name, balance, color } = req.body;
        const userId = req.userId;

        if (!name) return res.status(400).json({ error: "Wallet name is required" });

        const wallet = new Wallet({
            name,
            balance: balance || 0,
            color: color || "#2575fc",
            userId
        });

        await wallet.save();
        res.status(201).json(wallet);
    } catch (err) {
        res.status(500).json({ error: "Error creating wallet" });
    }
});

// =======================
// 4. UPDATE WALLET
// =======================
router.put('/:id', async (req, res) => {
    try {
        const { name, balance, color } = req.body;
        const userId = req.userId;

        const updatedWallet = await Wallet.findOneAndUpdate(
            { _id: req.params.id, userId },
            { $set: { name, balance, color } },
            { returnDocument: 'after', runValidators: true }
        );

        if (!updatedWallet) return res.status(404).json({ message: "Wallet not found" });
        res.json(updatedWallet);
    } catch (err) {
        res.status(500).json({ error: "Update failed", details: err.message });
    }
});

// =======================
// 5. TRANSFER BETWEEN WALLETS
// =======================
router.post('/transfer', async (req, res) => {
    try {
        const { fromWalletId, toWalletId, amount, note, date, category } = req.body;
        const userId = req.userId;

        const source = await Wallet.findOne({ _id: fromWalletId, userId });
        const target = await Wallet.findOne({ _id: toWalletId, userId });

        if (!source || !target) {
            return res.status(404).json({ message: "One or both wallets not found" });
        }

        if (source.balance < amount) {
            return res.status(400).json({ message: "Insufficient funds" });
        }

        source.balance -= Number(amount);
        target.balance += Number(amount);
        await source.save();
        await target.save();

        const Transaction = require('../models/Transaction');
        await Transaction.create({
            type: "transfer",
            amount: Number(amount),
            category: category || "Transfer",
            note: note || "Wallet Transfer",
            walletId: fromWalletId,
            date: date ? new Date(date) : new Date(),
            userId
        });

        res.json({ message: "Transfer successful" });
    } catch (err) {
        console.error("Backend Error:", err);
        res.status(500).json({ message: "Internal Server Error" });
    }
});

// =======================
// 6. DELETE WALLET
// =======================
router.delete('/:id', async (req, res) => {
    try {
        const userId = req.userId;
        const deleted = await Wallet.findOneAndDelete({ _id: req.params.id, userId });
        if (!deleted) return res.status(404).json({ message: "Wallet not found" });
        res.json({ message: "Wallet deleted successfully" });
    } catch (err) {
        res.status(500).json({ error: "Delete failed" });
    }
});

module.exports = router;
