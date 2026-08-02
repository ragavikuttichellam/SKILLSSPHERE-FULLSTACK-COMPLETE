const request = require('supertest');
const app = require('../../src/app');
const { User } = require('../../src/models/User');
const RefreshToken = require('../../src/models/RefreshToken');

const defaultUser = {
  firstName: 'Test',
  lastName: 'User',
  email: 'test@example.com',
  password: 'Password1',
  role: 'student',
};

describe('Auth flow', () => {
  it('registers a user without issuing authenticated access', async () => {
    const response = await request(app).post('/api/v1/auth/register').send(defaultUser);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe(defaultUser.email);
    expect(response.body.data.user.isEmailVerified).toBe(false);
    expect(response.body.data.verificationSent).toBe(true);
    expect(response.headers['set-cookie']).toBeUndefined();

    const user = await User.findOne({ email: defaultUser.email });
    expect(user).toBeTruthy();
    expect(user.isEmailVerified).toBe(false);
  });

  it('verifies a user email and issues session cookies', async () => {
    await request(app).post('/api/v1/auth/register').send(defaultUser);
    const user = await User.findOne({ email: defaultUser.email });
    const raw = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    const verifyRes = await request(app).get(`/api/v1/auth/verify-email/${raw}`);
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.data.user.email).toBe(defaultUser.email);
    expect(verifyRes.headers['set-cookie']).toBeDefined();
  });

  it('blocks login for unverified users', async () => {
    await request(app).post('/api/v1/auth/register').send(defaultUser);
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: defaultUser.email,
      password: defaultUser.password,
    });

    expect(loginRes.status).toBe(403);
    expect(loginRes.body.message).toContain('Email not verified');
  });

  it('logs in verified users, rotates refresh token, and protects routes', async () => {
    await request(app).post('/api/v1/auth/register').send(defaultUser);
    const user = await User.findOne({ email: defaultUser.email });
    const raw = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });
    await request(app).get(`/api/v1/auth/verify-email/${raw}`);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: defaultUser.email,
      password: defaultUser.password,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe(defaultUser.email);
    expect(loginRes.headers['set-cookie']).toBeDefined();

    const cookies = loginRes.headers['set-cookie'];
    const refreshRes = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookies);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.headers['set-cookie']).toBeDefined();

    const protectedRes = await request(app).get('/api/v1/auth/me').set('Cookie', cookies);
    expect(protectedRes.status).toBe(200);
    expect(protectedRes.body.data.user.email).toBe(defaultUser.email);
  });

  it('logs out and invalidates refresh token', async () => {
    await request(app).post('/api/v1/auth/register').send(defaultUser);
    const user = await User.findOne({ email: defaultUser.email });
    const raw = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });
    await request(app).get(`/api/v1/auth/verify-email/${raw}`);
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: defaultUser.email,
      password: defaultUser.password,
    });
    const cookies = loginRes.headers['set-cookie'];

    const logoutRes = await request(app).post('/api/v1/auth/logout').set('Cookie', cookies);
    expect(logoutRes.status).toBe(200);

    const refreshRes = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookies);
    expect(refreshRes.status).toBe(401);
  });
});
