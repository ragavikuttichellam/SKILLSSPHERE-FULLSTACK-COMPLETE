jest.mock('../../src/models/User');
jest.mock('../../src/models/RefreshToken');
jest.mock('../../src/models/Notification');
jest.mock('../../src/models/Resume');
jest.mock('../../src/models/Subscription');
jest.mock('../../src/config/cloudinary');
jest.mock('../../src/utils/logger');

const { User } = require('../../src/models/User');
const RefreshToken = require('../../src/models/RefreshToken');
const Notification = require('../../src/models/Notification');
const Resume = require('../../src/models/Resume');
const { Subscription } = require('../../src/models/Subscription');
const { deleteFromCloudinary } = require('../../src/config/cloudinary');
const { _deleteMe: deleteMe } = require('../../src/controllers/auth.controller');

function mockReqRes({ body = {}, user = { _id: 'user1' } } = {}) {
  const req = { body, user };
  const res = {
    statusCode: null,
    jsonBody: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.jsonBody = b; return this; },
    clearCookie: jest.fn(),
  };
  return { req, res };
}

function baseUser(overrides = {}) {
  return {
    _id: 'user1',
    authProvider: 'local',
    avatar: { url: 'https://res.cloudinary.com/demo/x.jpg', publicId: 'skillsphere/avatars/x' },
    comparePassword: jest.fn().mockResolvedValue(true),
    save: jest.fn().mockResolvedValue(),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  RefreshToken.deleteMany.mockResolvedValue({});
  RefreshToken.updateMany.mockResolvedValue({});
  Notification.deleteMany.mockResolvedValue({});
  Resume.deleteOne.mockResolvedValue({});
  Subscription.updateOne.mockResolvedValue({});
  deleteFromCloudinary.mockResolvedValue({});
});

describe('deleteMe — local account', () => {
  it('rejects with 400 when no password is supplied', async () => {
    const user = baseUser();
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const { req, res } = mockReqRes({ body: {} });
    await expect(deleteMe(req, res)).rejects.toMatchObject({ statusCode: 400 });
    expect(user.save).not.toHaveBeenCalled();
  });

  it('rejects with 401 when the password is wrong', async () => {
    const user = baseUser({ comparePassword: jest.fn().mockResolvedValue(false) });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const { req, res } = mockReqRes({ body: { password: 'wrong', confirm: 'DELETE' } });
    await expect(deleteMe(req, res)).rejects.toMatchObject({ statusCode: 401 });
    expect(user.save).not.toHaveBeenCalled();
  });

  it('anonymizes the user and cleans up owned data on success', async () => {
    const user = baseUser();
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const { req, res } = mockReqRes({ body: { password: 'correct-pass', confirm: 'DELETE' } });
    await deleteMe(req, res);

    // PII stripped, but the document itself (and its _id) is kept.
    expect(user.firstName).toBe('Deleted');
    expect(user.lastName).toBe('User');
    expect(user.email).toBe('deleted-user1@skillsphere.deleted');
    expect(user.isActive).toBe(false);
    expect(user.deletedAt).toBeInstanceOf(Date);
    expect(user.avatar).toEqual({ url: '', publicId: '' });
    expect(user.save).toHaveBeenCalledWith({ validateBeforeSave: false });

    // Exclusively-owned collections are hard-deleted.
    expect(RefreshToken.deleteMany).toHaveBeenCalledWith({ user: 'user1' });
    expect(Notification.deleteMany).toHaveBeenCalledWith({ user: 'user1' });
    expect(Resume.deleteOne).toHaveBeenCalledWith({ user: 'user1' });

    // Active subscription is fully cancelled, not just at period end.
    expect(Subscription.updateOne).toHaveBeenCalledWith(
      { user: 'user1', status: 'active' },
      expect.objectContaining({ status: 'cancelled', cancelAtPeriodEnd: false })
    );

    expect(deleteFromCloudinary).toHaveBeenCalledWith('skillsphere/avatars/x', 'image');
    expect(res.statusCode).toBe(200);
    expect(res.jsonBody.success).toBe(true);
  });

  it('still succeeds even if the avatar had no cloudinary asset', async () => {
    const user = baseUser({ avatar: { url: '', publicId: '' } });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const { req, res } = mockReqRes({ body: { password: 'correct-pass', confirm: 'DELETE' } });
    await deleteMe(req, res);

    expect(deleteFromCloudinary).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
  });
});

describe('deleteMe — OAuth account', () => {
  it('does not require a password for a google-auth account', async () => {
    const user = baseUser({ authProvider: 'google', avatar: { url: '', publicId: '' } });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const { req, res } = mockReqRes({ body: { confirm: 'DELETE' } });
    await deleteMe(req, res);

    expect(user.comparePassword).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
  });
});
