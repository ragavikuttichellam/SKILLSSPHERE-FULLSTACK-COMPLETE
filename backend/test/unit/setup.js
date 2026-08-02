// Unit-test setup — intentionally does NOT connect to any database (real or
// in-memory). Some modules under test (e.g. billing.controller.js) import
// Mongoose model files and src/config/env.js, which requires certain env
// vars to be *present as strings* (assertEnv() only checks they exist, it
// never opens a connection) — so we set those here and stop. If a test
// needs an actual database, it belongs in test/integration, not test/unit.
process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://unit-tests-do-not-connect/placeholder';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-32-characters-minimum!';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-32-characters-minimum!';
process.env.RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'test_key_secret_for_unit_tests';
