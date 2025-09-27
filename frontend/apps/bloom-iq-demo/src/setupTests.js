import '@testing-library/jest-dom'; // Add custom jest-dom matchers
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom/matchers';

expect.extend(matchers); // extend Vitest's expect with jest-dom matchers

class ResizeObserver { // implementation for Recharts
  constructor(callback) {}
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = ResizeObserver;

// clean up after each test
afterEach(() => {
  cleanup();
});