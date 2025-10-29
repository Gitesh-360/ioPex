require('dotenv').config();
const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const logger = require('./config/logger');
const authRoutes = require('./routes/auth');
const socketAuthMiddleware = require('./middlewares/socketAuth');
const Message = require('./models/Message');
const User = require('./models/User');
const { addSocket, removeSocket, getOnlineUsers } = require('./services/presenceService');

const PORT = process.env.PORT || 4000;
const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/realtime_chat';
const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth', authRoutes);

// Protected example route: fetch messages between me and other user
const authMiddleware = require('./middlewares/authMiddleware');

app.get('/api/messages/:withUserId', authMiddleware, async (req, res) => {
    try {
        const { withUserId } = req.params;
        const me = req.user.id;
        // find messages where (sender=me AND receiver=withUserId) OR (sender=withUserId AND receiver=me)
        const messages = await Message.find({
            $or: [
                { sender: me, receiver: withUserId },
                { sender: withUserId, receiver: me }
            ]
        }).sort({ timestamp: 1 }).lean();
        return res.json(messages);
    } catch (err) {
        logger.error('fetch.messages.error', { err: err.message });
        return res.status(500).json({ message: 'Server error' });
    }
});

async function start() {
    await mongoose.connect(MONGO);
    logger.info('mongodb.connected');

    const server = http.createServer(app);
    const io = new Server(server, {
        cors: { origin: '*' } // restrict in prod
    });

    // Apply socket auth middleware
    io.use(socketAuthMiddleware);

    io.on('connection', async (socket) => {
        const { id: userId, username } = socket.user;
        logger.info('socket.connect', { socketId: socket.id, userId });

        // add socket to presence
        await addSocket(userId, socket.id);

        // broadcast updated online list (could also broadcast per-event)
        io.emit('presence:update', { online: getOnlineUsers() });

        // handle incoming messages
        socket.on('send_message', async ({ toUserId, content }, ack) => {
            try {
                if (!toUserId || !content) {
                    return ack?.({ status: 'error', message: 'toUserId and content required' });
                }
                // persist
                const msg = await Message.create({ sender: userId, receiver: toUserId, content: content });
                logger.info('message.saved', { id: msg._id, from: userId, to: toUserId });

                // emit to receiver socket(s)
                const toUser = await User.findById(toUserId);
                if (toUser?.sockets?.length) {
                    toUser.sockets.forEach(sid => {
                        io.to(sid).emit('receive_message', {
                            _id: msg._id,
                            sender: userId,
                            receiver: toUserId,
                            content,
                            timestamp: msg.timestamp
                        });
                    });
                }
                // also emit back to sender for local update
                socket.emit('message:sent', { _id: msg._id, sender: userId, receiver: toUserId, content, timestamp: msg.timestamp });

                ack?.({ status: 'ok', id: msg._id });
            } catch (err) {
                logger.error('send.message.error', { err: err.message });
                ack?.({ status: 'error', message: 'Server error' });
            }
        });

        socket.on('disconnect', async (reason) => {
            logger.info('socket.disconnect', { socketId: socket.id, reason, userId });
            await removeSocket(userId, socket.id);
            io.emit('presence:update', { online: getOnlineUsers() });
        });
    });

    server.listen(PORT, () => logger.info(`Server listening on ${PORT}`));
}

start().catch(err => {
    logger.error('server.start.error', { err: err.message });
    process.exit(1);
});
