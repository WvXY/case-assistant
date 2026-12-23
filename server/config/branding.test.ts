import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brandingDefaults } from './branding';

const development = { NODE_ENV: 'development', VITE_SUPPORT_TEAM_NAME: 'Local preview', VITE_SUPPORT_ESCALATION_TIMEZONE: 'UTC+03:00' };
const production = { ...development, NODE_ENV: 'production' };

test('production does not inherit local Vite branding', () => {
  assert.deepEqual(brandingDefaults(development), { team: 'Local preview', timezone: 'UTC+03:00' });
  assert.deepEqual(brandingDefaults(production), { team: 'Customer Support', timezone: 'UTC' });
});

test('explicit server settings can override the neutral defaults', () => {
  const env = { ...production, SUPPORT_TEAM_NAME: 'Example support', SUPPORT_ESCALATION_TIMEZONE: 'Europe/London' };
  assert.deepEqual(brandingDefaults(env), { team: 'Example support', timezone: 'Europe/London' });
});
