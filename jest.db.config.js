import base from './jest.config.js';

export default {
  ...base,
  roots: ['<rootDir>/tests/db'],
  testPathIgnorePatterns: [],
  globalSetup: '<rootDir>/tests/db/global-setup.js',
  maxWorkers: 1,
};
