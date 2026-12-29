import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeGeocodeLocation,
  parseNominatimResult
} from '../src/services/openStreetMapGeocoder.js';

test('normalizes city names and removes a trailing India suffix', () => {
  assert.deepEqual(normalizeGeocodeLocation('  Jaipur, Rajasthan, India '), {
    key: 'jaipur, rajasthan',
    query: 'Jaipur, Rajasthan'
  });
});

test('rejects empty, overlong, and non-location input', () => {
  for (const location of ['', 'A'.repeat(121), 'https://example.com']) {
    assert.throws(() => normalizeGeocodeLocation(location), { status: 400 });
  }
});

test('accepts Indian coordinates and rejects invalid or out-of-country results', () => {
  assert.deepEqual(parseNominatimResult({
    lat: '26.9124',
    lon: '75.7873',
    display_name: 'Jaipur, Rajasthan, India'
  }), {
    latitude: 26.9124,
    longitude: 75.7873,
    displayName: 'Jaipur, Rajasthan, India'
  });

  assert.deepEqual(parseNominatimResult({ lat: '40.7128', lon: '-74.0060' }), {
    latitude: null,
    longitude: null,
    displayName: null
  });
});
