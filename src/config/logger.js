const winston = require('winston');
const { LOG_LEVEL = 'info' } = process.env;

const logger = winston.createLogger({
    level: LOG_LEVEL,
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message, meta }) => {
            const m = meta ? ` ${JSON.stringify(meta)}` : '';
            return `${timestamp} [${level.toUpperCase()}] ${message}${m}`;
        })
    ),
    transports: [new winston.transports.Console()]
});

module.exports = logger;
