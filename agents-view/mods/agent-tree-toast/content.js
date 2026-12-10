// Completion notices identify the work before the program and space.
const clean = value => typeof value === 'string'
  ? value.replace(/[\x00-\x1f\x7f]/g, ' ').replace(/^\[ [!.] \]\s*/, '').replace(/^[✋⏳✦⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*(?:[-·]\s*)?/u, '').trim()
  : '';
const informative = (value, agent) => {
  const label = clean(value);
  if (!label || /^\d+$/.test(label) || /^[~/]|^[A-Za-z]:\\/.test(label)) return '';
  const generic = [agent?.address, agent?.program?.name, agent?.program?.key, agent?.app].filter(Boolean).map(item => item.toLowerCase());
  return generic.includes(label.toLowerCase()) ? '' : label;
};

export function notificationContent(notification, agentList = [], paneList = [], spaceList = []) {
  const original = { title: notification.title ?? '', body: notification.body ?? '' };
  const action = notification.action;
  // Preserve application errors and unrelated notifications verbatim.
  if (notification.level === 'error' || !['agent.focus', 'pane.focus'].includes(action?.name)
    || !/\b(?:finished|needs you|needs input|blocked)\s*$/i.test(original.title)) return original;
  const target = action.args?.terminal;
  const pane = paneList.find(item => target ? item.terminal === target : item.pane === action.args?.pane);
  const agent = agentList.find(item => target ? item.address === target : item.pane === pane?.pane);
  const tabId = agent?.tab ?? pane?.tab;
  const space = spaceList.find(item => item.id === agent?.space || item.tabs?.some(tab => tab.id === tabId));
  const tab = space?.tabs?.find(item => item.id === tabId);
  const task = informative(agent?.pane_name ?? pane?.name, agent)
    || (tab?.named ? informative(tab.name, agent) : '')
    || informative(agent?.title ?? pane?.title, agent);
  const context = clean(agent?.space_name || space?.name) || clean(original.body).replace(/\s*\/\s*\d+\s*$/, '');
  if (!task) return { title: original.title, body: context };
  return { title: task, body: [original.title, context].filter(Boolean).join(' · ') };
}
