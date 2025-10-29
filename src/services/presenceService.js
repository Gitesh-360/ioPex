const User = require('../models/User');
const logger = require('../config/logger');

// Map userId -> Set of socketIds
const onlineMap = new Map();

async function addSocket(userId, socketId) {
    const s = onlineMap.get(String(userId)) || new Set();
    s.add(socketId);
    onlineMap.set(String(userId), s);
    // if newly online (first socket), update DB
    if (s.size === 1) {
        await User.findByIdAndUpdate(userId, { online: true, $addToSet: { sockets: socketId } });
        logger.info('user.online', { userId });
    } else {
        // update sockets array
        await User.findByIdAndUpdate(userId, { $addToSet: { sockets: socketId } });
    }
}

async function removeSocket(userId, socketId) {
    const key = String(userId);
    const s = onlineMap.get(key);
    if (!s) return;
    s.delete(socketId);
    if (s.size === 0) {
        onlineMap.delete(key);
        await User.findByIdAndUpdate(userId, { online: false, sockets: [] });
        logger.info('user.offline', { userId });
    } else {
        onlineMap.set(key, s);
        await User.findByIdAndUpdate(userId, { $pull: { sockets: socketId } });
    }
}

function getOnlineUsers() {
    return Array.from(onlineMap.keys());
}

module.exports = { addSocket, removeSocket, getOnlineUsers };
