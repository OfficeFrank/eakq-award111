import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_VOTE_CHOICES, parseVoteDrafts, updateVoteDraft } from '../lib/vote-drafts.mjs';

test('drafts allow one choice per category and at most eight categories', () => {
  let drafts = {};
  for (let i = 0; i < MAX_VOTE_CHOICES; i++) drafts = updateVoteDraft(drafts, `category-${i}`, { id: String(i), name: 'مرشح' });
  assert.equal(Object.keys(drafts).length, 8);
  assert.equal(updateVoteDraft(drafts, 'extra', { id: '9', name: 'مرشح' }), drafts);
  drafts = updateVoteDraft(drafts, 'category-0', { id: 'new', name: 'مرشح آخر' });
  assert.equal(drafts['category-0'].id, 'new');
  assert.equal(Object.keys(updateVoteDraft(drafts, 'category-0', null)).length, 7);
});

test('invalid saved drafts are ignored', () => {
  assert.deepEqual(parseVoteDrafts('invalid'), {});
  assert.deepEqual(parseVoteDrafts('null'), {});
  assert.deepEqual(parseVoteDrafts('{"a":{"id":"1","name":"اسم"},"b":null}'), { a: { id: '1', name: 'اسم' } });
});
