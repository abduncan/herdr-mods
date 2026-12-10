import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assemble, countNodes, metadataLabel, urgency } from '../mods/agent-tree/tree.js';
const agent = address => ({ address, tab_name: address, status: 'working' });
const terminal = (address, parent = null) => ({ address, parent, state: 'live', status: 'working' });
test('joins terminal helpers and internal nested records; core status wins', () => {
  const root = { ...terminal('t1'), records: { a: { state: 'working', title: 'Review' }, b: { state: 'blocked', title: 'Check' } } };
  const [tree] = assemble([agent('t1')], [root, terminal('t2', 't1')], { t1: { model: 'claude-opus-5-5', children: [{ id: 'a', model: 'claude-sonnet-4-6' }, { id: 'b', parentId: 'a', status: 'idle', effort: 'high' }] } });
  assert.equal(tree.children.length, 2);
  assert.equal(tree.children[0].children[0].status, 'blocked');
  assert.equal(countNodes(tree.children), 3);
  assert.equal(urgency(tree), 4);
  assert.equal(metadataLabel(tree), 'Opus 5.5');
});
test('dead and stale records never appear; completed native helpers remain truthful', () => {
  const [tree] = assemble([agent('t1')], [terminal('t1'), { ...terminal('t2', 't1'), state: 'finished' }], { t1: { children: [{ id: 'gone', title: 'Old helper', status: 'working' }] } });
  assert.deepEqual(tree.children, []);
});
test('malformed internal cycles are flattened and cannot recurse forever', () => {
  const root = { ...terminal('t1'), records: { a: { state: 'working' }, b: { state: 'working' } } };
  const [tree] = assemble([agent('t1')], [root], { t1: { children: [{ id: 'a', parentId: 'b' }, { id: 'b', parentId: 'a' }] } });
  assert.equal(tree.children.length, 2);
  assert.equal(countNodes(tree.children), 2);
});
test('kept helpers have one root unless pinned', () => {
  const terminals = [terminal('t1'), terminal('t2', 't1')];
  assert.equal(assemble([agent('t1'), agent('t2')], terminals).length, 1);
  assert.equal(assemble([agent('t1'), { ...agent('t2'), pinned: true }], terminals).length, 2);
});
test('unknown effort stays absent and model identifiers format cleanly', () => {
  assert.equal(metadataLabel({ model: 'gpt-6.2-sol', effort: 'high' }), 'GPT-6.2 Sol · high');
  assert.equal(metadataLabel({}), '');
});
