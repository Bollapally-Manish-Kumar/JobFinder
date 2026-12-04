import test from 'node:test';
import assert from 'node:assert/strict';
import { isHttpUrl, normalizeHttpUrl } from '../src/utils/safeUrl.js';

test('isHttpUrl accepts only http(s)', () => {
  assert.equal(isHttpUrl('https://example.com/job/1'), true);
  assert.equal(isHttpUrl('http://example.com'), true);
  const bad = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)',
    'data:text/html,hi', 'vbscript:x', 'file:///etc/passwd', 'ftp://example.com',
    '//example.com', '/relative', '', null, undefined, 42];
  for (const v of bad) assert.equal(isHttpUrl(v), false, String(v));
});

test('normalizeHttpUrl handles bare domains and bad schemes', () => {
  assert.equal(normalizeHttpUrl('linkedin.com/in/test'), 'https://linkedin.com/in/test');
  assert.equal(normalizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(normalizeHttpUrl('data:text/html,hi'), null);
  assert.equal(normalizeHttpUrl(''), null);
});
