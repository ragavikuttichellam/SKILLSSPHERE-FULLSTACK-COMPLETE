jest.mock('../../src/models/Course');
jest.mock('../../src/models/Enrollment');

const { Course } = require('../../src/models/Course');
const Enrollment = require('../../src/models/Enrollment');
const { _submitReview: submitReview } = require('../../src/controllers/course.controller');

function mockReqRes({ body = {}, params = {}, user = { _id: 'user1', firstName: 'Test', lastName: 'Student' } } = {}) {
  const req = { body, params, user };
  const res = {
    statusCode: null,
    jsonBody: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.jsonBody = b; return this; },
  };
  return { req, res };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('submitReview — gating', () => {
  it('rejects with 404 when the course does not exist or is not published', async () => {
    Course.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });

    const { req, res } = mockReqRes({ params: { id: 'course1' }, body: { value: 5 } });
    await expect(submitReview(req, res)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('rejects with 403 when the user is not enrolled', async () => {
    Course.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ _id: 'course1', status: 'published' }) });
    Enrollment.findOne.mockResolvedValue(null);

    const { req, res } = mockReqRes({ params: { id: 'course1' }, body: { value: 5 } });
    await expect(submitReview(req, res)).rejects.toMatchObject({ statusCode: 403 });
    expect(Course.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects with 403 when enrolled but not yet course-complete', async () => {
    Course.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ _id: 'course1', status: 'published' }) });
    Enrollment.findOne.mockResolvedValue({ certificateEligible: false });

    const { req, res } = mockReqRes({ params: { id: 'course1' }, body: { value: 5 } });
    await expect(submitReview(req, res)).rejects.toMatchObject({ statusCode: 403 });
    expect(Course.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects with 409 when the atomic duplicate-guarded push matches no document', async () => {
    Course.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ _id: 'course1', status: 'published' }) });
    Enrollment.findOne.mockResolvedValue({ certificateEligible: true });
    Course.findOneAndUpdate.mockResolvedValue(null); // user already has a rating.user match

    const { req, res } = mockReqRes({ params: { id: 'course1' }, body: { value: 5 } });
    await expect(submitReview(req, res)).rejects.toMatchObject({ statusCode: 409 });
    expect(Course.findByIdAndUpdate).not.toHaveBeenCalled();
  });
});

describe('submitReview — success path', () => {
  it('pushes the rating, atomically recomputes the aggregate, and returns it', async () => {
    Course.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ _id: 'course1', status: 'published' }) });
    Enrollment.findOne.mockResolvedValue({ certificateEligible: true });
    Course.findOneAndUpdate.mockResolvedValue({ _id: 'course1' }); // pre-push doc, non-null = push succeeded

    const newRating = {
      user: 'user1',
      value: 4,
      review: 'Solid course',
      toObject() { return { user: 'user1', value: 4, review: 'Solid course' }; },
    };
    Course.findByIdAndUpdate.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        averageRating: 4.3,
        ratingsCount: 3,
        ratings: [{}, {}, newRating],
      }),
    });

    const { req, res } = mockReqRes({ params: { id: 'course1' }, body: { value: 4, review: 'Solid course' } });
    await submitReview(req, res);

    // Duplicate-guarded atomic push — the $ne filter is what prevents a
    // concurrent double-submit, not an application-level check.
    expect(Course.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'course1', 'ratings.user': { $ne: 'user1' } },
      { $push: { ratings: { user: 'user1', value: 4, review: 'Solid course' } } },
      { new: false }
    );

    // Recompute reads live state via aggregation, not a value held in JS.
    const [id, pipeline] = Course.findByIdAndUpdate.mock.calls[0];
    expect(id).toBe('course1');
    expect(pipeline[0].$set.ratingsCount).toEqual({ $size: '$ratings' });
    expect(pipeline[0].$set.averageRating).toEqual({ $round: [{ $avg: '$ratings.value' }, 1] });

    expect(res.statusCode).toBe(201);
    expect(res.jsonBody.data.averageRating).toBe(4.3);
    expect(res.jsonBody.data.ratingsCount).toBe(3);
    expect(res.jsonBody.data.rating.value).toBe(4);
  });
});
