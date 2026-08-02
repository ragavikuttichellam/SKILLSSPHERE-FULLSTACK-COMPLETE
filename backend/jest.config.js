// Two separate Jest "projects" so unit tests never depend on a database:
//
// - unit:        pure logic, no DB of any kind. Runs anywhere, including
//                fully network-restricted CI runners. See test/unit/setup.js.
// - integration: full request/DB flows via supertest + mongodb-memory-server.
//                Needs outbound network access (to fetch the mongod binary)
//                unless one is already cached locally.
//
// `npm test` runs both. `npm run test:unit` runs only the network-independent
// suite — use that one in restricted CI environments.
module.exports = {
  projects: [
    {
      displayName: 'unit',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/unit/**/*.test.js'],
      setupFiles: ['<rootDir>/test/unit/setup.js'],
    },
    {
      displayName: 'integration',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/test/integration/**/*.test.js'],
      setupFilesAfterEnv: ['<rootDir>/test/integration/setup.js'],
      testTimeout: 30000,
    },
  ],
};
