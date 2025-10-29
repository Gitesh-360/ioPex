// This is a lightweight test example (not full integration)
const request = require('supertest');
const express = require('express');
const bodyParser = require('express').json;
const authRoutes = require('../routes/auth');

const app = express();
app.use(bodyParser());
app.use('/api/auth', authRoutes);

describe('Auth routes (smoke)', () => {
    test('register validation', async () => {
        const res = await request(app).post('/api/auth/register').send({});
        expect(res.statusCode).toBe(400);
    });
    test('login validation', async () => {
        const res = await request(app).post('/api/auth/login').send({});
        expect(res.statusCode).toBe(400);
    });
});
