import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePagination } from '../src/controllers/jobController.js';

test('job pagination defaults invalid values and caps result size', () => {
  assert.deepEqual(parsePagination({ page: '-2', limit: 'not-a-number' }), {
    page: 1,
    limit: 20,
    skip: 0
  });
  assert.deepEqual(parsePagination({ page: '3', limit: '500' }), {
    page: 3,
    limit: 100,
    skip: 200
  });

  const largePage = parsePagination({ page: String(Number.MAX_SAFE_INTEGER), limit: '100' });
  assert.ok(Number.isSafeInteger(largePage.skip));
});
