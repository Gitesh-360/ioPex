const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../config/logger');

const { JWT_SECRET = 'secret', JWT_EXPIRES_IN = '1d' } = process.env;

exports.register = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) return res.status(400).json({ message: 'username & password required' });

        const exists = await User.findOne({ username });
        if (exists) return res.status(409).json({ message: 'username already taken' });

        const hash = await bcrypt.hash(password, 10);
        const user = await User.create({ username, password: hash });
        return res.status(201).json({ id: user._id, username: user.username });
    } catch (err) {
        logger.error('register.error', { err: err.message });
        return res.status(500).json({ message: 'server error' });
    }
};

exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) return res.status(400).json({ message: 'username & password required' });

        const user = await User.findOne({ username });
        if (!user) return res.status(401).json({ message: 'invalid credentials' });

        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ message: 'invalid credentials' });

        const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
        return res.json({ token, user: { id: user._id, username: user.username } });
    } catch (err) {
        logger.error('login.error', { err: err.message });
        return res.status(500).json({ message: 'server error' });
    }
};
