'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
let JSDOM;
try { ({ JSDOM } = require('/tmp/tenv/node_modules/jsdom')); } catch (_) {
  try { ({ JSDOM } = require('jsdom')); } catch (_) { JSDOM = null; }
}
const skip = !JSDOM && 'jsdom is not installed (see AGENTS.md §2)';
const card = fs.readFileSync(path.join(__dirname, '..', '..', 'cards', 'collaboration.html'), 'utf8');

test('team/member/task data stays text and never becomes executable markup or inline JavaScript', { skip }, async () => {
  const injection = '<img src=x onerror="window.__collabInjected=true">';
  const taskId = "1');window.__collabInjected=true;//";
  const dom = new JSDOM(card, {
    url: 'https://tools.example.test/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.__collabInjected = false;
      window.confirm = () => true;
      window.localStorage.setItem('tp-tasks', JSON.stringify([{
        id: taskId, member: `Team ${injection}`, task: `Task ${injection}`, priority: injection,
        deadline: '', status: 'todo', createdAt: '2026-01-01T00:00:00.000Z'
      }]));
      window.localStorage.setItem('tp-members', JSON.stringify([{ name: `Team ${injection}`, role: `Role ${injection}` }]));
    }
  });
  const w = dom.window;
  try {
    await new Promise(resolve => w.setTimeout(resolve, 20));
    const list = w.document.getElementById('task-list-container');
    assert.equal(list.querySelector('img'), null, 'saved task fields created an image element');
    assert.equal(w.__collabInjected, false, 'saved data executed an event handler');
    const status = list.querySelector('[data-task-status]');
    assert.ok(status, 'task status control did not render');
    assert.equal(status.getAttribute('onchange'), null, 'user-derived IDs must not be embedded in inline JavaScript');
    assert.equal(status.dataset.id, taskId, 'event delegation must preserve the task id safely');
    status.value = 'done';
    status.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(JSON.parse(w.localStorage.getItem('tp-tasks'))[0].status, 'done', 'delegated status change lost the task ID');
    list.querySelector('[data-task-delete]').click();
    assert.equal(JSON.parse(w.localStorage.getItem('tp-tasks')).length, 0, 'delegated delete did not remove the task');

    const memberInput = w.document.getElementById('team-member');
    memberInput.value = 'team';
    w.tpSuggestMembers();
    const suggestions = w.document.getElementById('member-suggestions');
    assert.equal(suggestions.querySelector('img'), null, 'saved member fields created an image element in suggestions');
    const suggestion = suggestions.querySelector('button[data-member-index="0"]');
    assert.ok(suggestion, 'member suggestion is not keyboard-operable');
    suggestion.click();
    assert.equal(memberInput.value, `Team ${injection}`, 'safe suggestion selection changed the member text');
    assert.equal(w.__collabInjected, false, 'member data executed an event handler');
  } finally {
    dom.window.close();
  }
});
