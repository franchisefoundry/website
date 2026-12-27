// Run: npm run test:foundry
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coversArea, scoreMatch } from './matching.ts'
import type { FranchiseeProfile, FranchisorProfile } from './supabase/types.ts'

const person = { investment_min: 50_000, investment_max: 100_000, preferred_locations: ['leeds'] } as FranchiseeProfile
const brand = (locations_available: string[]) => ({ investment_min: 60_000, locations_available }) as FranchisorProfile

test('a brand open everywhere matches any city', () => {
  for (const area of ['all locations', 'Nationwide', 'UK-wide', 'anywhere across the uk and northern ireland']) {
    assert.ok(coversArea(['leeds'], [area]), area)
    assert.ok(scoreMatch(person, brand([area])) > 0, area)
  }
  assert.ok(coversArea(['leeds'], ['london', 'nationwide']))
})

test('a brand open only elsewhere still doesn’t match', () => {
  for (const area of ['london', 'university cities', 'england-wide except leeds']) assert.equal(scoreMatch(person, brand([area])), 0, area)
  assert.ok(coversArea(['leeds', 'london'], ['london']))
})
