const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["income", "expense", "transfer"],
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    category: {
        type: String,
        default: "Uncategorized"
    },
    // Used for showing which wallet the money moved from
    fromAccount: {
        type: String
    },
    // Used for transfers (Wallet A to Wallet B)
    toAccount: {
        type: String
    },
    note: {
        type: String,
        default: ""
    },
    date: {
        type: Date,
        default: Date.now
    },
    // Optional: Link to the specific Wallet ID if needed for deeper logic
    walletId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Wallet"
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
});

module.exports = mongoose.model("Transaction", transactionSchema);
