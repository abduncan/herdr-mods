import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followState, pauseFollow, receiveOutput, resumeFollow, canJump } from '../mods/agent-tree/follow.js';
test('manual scrolling cancels an already-scheduled jump', () => {
  const state = followState();
  const scheduled = state.revision;
  assert.equal(canJump(state, scheduled), true);
  pauseFollow(state);
  assert.equal(canJump(state, scheduled), false);
  resumeFollow(state);
  assert.equal(canJump(state, scheduled), false);
});
test('bounded tail replacement stays buffered throughout reading', () => {
  const state = followState();
  const shown = { text: 'old tail', blocks: [{ text: 'read here' }] };
  pauseFollow(state);
  const newer = { text: 'new tail', blocks: [{ text: 'different block at same index' }] };
  assert.equal(receiveOutput(state, shown, newer), false);
  assert.equal(shown.blocks[0].text, 'read here');
  const newest = { text: 'latest tail' };
  assert.equal(receiveOutput(state, shown, newest), false);
  assert.equal(resumeFollow(state), newest);
  assert.equal(state.following, true);
  assert.equal(state.pending, null);
});
test('unchanged polling does not replace or remeasure the document', () => {
  const state = followState();
  assert.equal(receiveOutput(state, { text: 'same' }, { text: 'same' }), false);
  assert.equal(receiveOutput(state, null, { text: 'first' }), true);
});
