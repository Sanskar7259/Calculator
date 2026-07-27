module.exports = {
    testEnvironment: 'node',
    testMatch: ['**/tests/**/*.test.js'],
    collectCoverageFrom: ['Version_1/*.js', 'Version_2/*.js'],
    coverageReporters: ['text', 'lcov']
};
