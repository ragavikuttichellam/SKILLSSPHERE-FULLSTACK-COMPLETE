const express = require('express');
const request = require('supertest');

// Mock Cloudinary's network call so this stays a true unit test (no real
// credentials or network access needed) — everything else (multer config,
// validation, error handling, controller logic) runs for real.
const cloudinaryConfig = require('../../src/config/cloudinary');
cloudinaryConfig.uploadToCloudinary = async (buffer, folder) => ({
  url: `https://res.cloudinary.com/demo/image/upload/v1/${folder}/mock123.jpg`,
  publicId: `${folder}/mock123`,
});

const { uploadImage: multerImage } = require('../../src/middleware/upload.middleware');
const uploadController = require('../../src/controllers/upload.controller');
const errorMiddleware = require('../../src/middleware/error.middleware');

function buildApp() {
  const app = express();
  // Real auth (verifyJWT etc.) is exercised in test/integration/auth.test.js
  // against a real DB — this test isolates the upload pipeline itself, so a
  // minimal mock user is attached directly instead.
  app.use((req, res, next) => {
    req.user = { _id: 'mockid', avatar: {}, save: async function () { return this; } };
    next();
  });
  app.post('/uploads/avatar', multerImage.single('avatar'), uploadController.uploadAvatar);
  app.post('/uploads/image', multerImage.single('image'), uploadController.uploadImage);
  app.use(errorMiddleware);
  return app;
}

describe('upload pipeline (multer + controller + error handling)', () => {
  const app = buildApp();

  it('accepts a valid avatar upload', async () => {
    const res = await request(app)
      .post('/uploads/avatar')
      .attach('avatar', Buffer.from('fake-image-bytes'), { filename: 'photo.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(200);
    expect(res.body.data.avatar.url).toBeTruthy();
    expect(res.body.data.avatar.publicId).toBeTruthy();
  });

  it('rejects a disallowed file type', async () => {
    const res = await request(app)
      .post('/uploads/avatar')
      .attach('avatar', Buffer.from('fake-pdf-bytes'), { filename: 'resume.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Unsupported file type/);
  });

  it('rejects a request with no file attached', async () => {
    const res = await request(app).post('/uploads/avatar');
    expect(res.status).toBe(400);
  });

  it('accepts a generic image upload and routes to the requested folder', async () => {
    const res = await request(app)
      .post('/uploads/image')
      .field('folder', 'course-thumbnail')
      .attach('image', Buffer.from('fake-image-bytes'), { filename: 'thumb.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data.url).toContain('course-thumbnails');
  });

  it('rejects a file over the 5MB limit with a clean error message', async () => {
    const bigBuffer = Buffer.alloc(6 * 1024 * 1024);
    const res = await request(app)
      .post('/uploads/avatar')
      .attach('avatar', bigBuffer, { filename: 'huge.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/too large/i);
  });
});
