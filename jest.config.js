/** @type {import('jest').Config} */
module.exports = {
  // Usar ts-jest para manejar TypeScript
  preset: 'ts-jest',
  testEnvironment: 'node',

  // Directorios de código fuente y tests
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  
  // Configuración de TypeScript
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  
  // Cobertura de código
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts', // Archivo de entrada
    '!src/prisma/seed.ts', // Archivo de seeder
  ],
  coverageThreshold: {
    global: {
      branches: 47,
      functions: 80,
      lines: 65,
      statements: 69,
    },
  },

  // Configuración de módulos
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  // Setup y teardown
  globalSetup: '<rootDir>/tests/setup/globalSetup.ts',
  globalTeardown: '<rootDir>/tests/setup/globalTeardown.ts',
  setupFilesAfterEnv: ['<rootDir>/tests/setup/setupTests.ts'],

  // Timeout para tests (útil para tests de BD)
  testTimeout: 10000,

  // Ejecutar tests en serie para evitar conflictos de BD
  maxWorkers: 1,

  // Verbose output
  verbose: true,

  // Ignorar archivos
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  modulePathIgnorePatterns: ['/dist/'],
};
