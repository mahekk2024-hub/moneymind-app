const mongoose = require('mongoose');

const WalletSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true,
        trim: true // Removes accidental spaces like " Cash"
    },
    balance: { 
        type: Number, 
        default: 0 
    },
    color: { 
        type: String, 
        default: '#2d2d44' 
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Wallet', WalletSchema);
