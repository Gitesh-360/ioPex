const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { type: String, unique: true, required: true, index: true },
    password: { type: String, required: true },
    online: { type: Boolean, default: false },
    sockets: { type: [String], default: [] } // store socket ids if multiple connections
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
