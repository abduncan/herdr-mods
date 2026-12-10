import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notificationContent } from '../mods/agent-tree-toast/content.js';
const notice = { title: 'Codex finished', body: 'herdr configuration / 1', level: 'info', action: { name: 'agent.focus', args: { terminal: 't1' } } };
const agent = { address: 't1', pane: 'p1', tab: 'tab1', space: 's1', space_name: 'herdr configuration', title: '[ . ] Build agent tree', program: { name: 'Codex', key: 'codex' }, app: 'codex' };
const space = { id: 's1', name: 'herdr configuration', tabs: [{ id: 'tab1', name: '1', named: false }] };
test('unnamed numeric tab gives way to live task title', () => {
  assert.deepEqual(notificationContent(notice, [agent], [], [space]), { title: 'Build agent tree', body: 'Codex finished · herdr configuration' });
});
test('explicit named tab takes precedence over generated agent title', () => {
  const named = { ...space, tabs: [{ id: 'tab1', name: 'Customer lookup', named: true }] };
  assert.equal(notificationContent(notice, [agent], [], [named]).title, 'Customer lookup');
});
test('pane name takes precedence over named tab and agent title', () => {
  assert.equal(notificationContent(notice, [{ ...agent, pane_name: 'Review search' }], [], [space]).title, 'Review search');
});
test('pane.focus notification resolves its target pane', () => {
  const byPane = { ...notice, action: { name: 'pane.focus', args: { pane: 'p1' } } };
  assert.equal(notificationContent(byPane, [agent], [{ pane: 'p1', terminal: 't1', tab: 'tab1' }], [space]).title, 'Build agent tree');
});
test('missing meaningful title still removes automatic slash-number context', () => {
  assert.deepEqual(notificationContent(notice, [{ ...agent, title: 'Codex' }], [], [space]), { title: 'Codex finished', body: 'herdr configuration' });
  assert.deepEqual(notificationContent(notice), { title: 'Codex finished', body: 'herdr configuration' });
});
test('unrelated notices and application errors remain unchanged', () => {
  const app = { title: 'Files updated', body: '/project/1', level: 'info' };
  assert.deepEqual(notificationContent(app, [agent], [], [space]), { title: app.title, body: app.body });
  const error = { ...notice, level: 'error' };
  assert.deepEqual(notificationContent(error, [agent], [], [space]), { title: notice.title, body: notice.body });
});
test('blocked notification preserves event and context beneath task', () => {
  const blocked = { ...notice, title: 'Codex needs you', level: 'warning' };
  assert.equal(notificationContent(blocked, [agent], [], [space]).body, 'Codex needs you · herdr configuration');
});
