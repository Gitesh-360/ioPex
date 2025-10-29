const jwt = require('jsonwebtoken');
const logger = require('../config/logger');
const { JWT_SECRET = 'secret' } = process.env;

module.exports = (req, res, next) => {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });

    const token = auth.split(' ')[1];
    try {
        const payload = jwt.verify(token, JWT_SECRET);
        req.user = payload;
        next();
    } catch (err) {
        logger.warn('auth.verify.failed', { err: err.message });
        return res.status(401).json({ message: 'Invalid token' });
    }
};
