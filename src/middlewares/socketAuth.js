const jwt = require('jsonwebtoken');
const logger = require('../config/logger');
const User = require('../models/User');
const { JWT_SECRET = 'secret' } = process.env;

async function socketAuthMiddleware(socket, next) {
    try {
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;
        if (!token) return next(new Error('Authentication error: token required'));

        const payload = jwt.verify(token, JWT_SECRET);
        // attach user info
        socket.user = { id: payload.id, username: payload.username };
        return next();
    } catch (err) {
        logger.warn('socket.auth.failed', { err: err.message });
        return next(new Error('Authentication error'));
    }
}

module.exports = socketAuthMiddleware;
