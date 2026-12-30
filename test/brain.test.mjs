import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'cli.mjs');
let base, root, brain;

const node = (args, options = {}) => {
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', ...options });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const tool = (...args) => node([path.join(brain, 'brain.mjs'), ...args]);
const hook = (event, payload = {}, agent = 'claude') => node([path.join(brain, 'brain.mjs'), 'hook', event, '--agent', agent],
  { input: JSON.stringify({ session_id: 's1', cwd: root, ...payload }) });
const file = (name) => path.join(brain, name);
const text = (name) => fs.readFileSync(file(name), 'utf8');
const write = (name, body) => { fs.mkdirSync(path.dirname(file(name)), { recursive: true }); fs.writeFileSync(file(name), body); };
const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
const errors = 'projects/current/errors.md';

function transcript(...events) {
  const name = path.join(base, 'transcript.jsonl');
  fs.writeFileSync(name, events.map((e) => JSON.stringify(e)).join('\n') + '\n');
  return name;
}
const says = (content) => ({ type: 'user', message: { content } });
const uses = (name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
const edit = () => uses('Edit', { file_path: path.join(root, 'app.js') });

beforeEach(() => {
  base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), '2brain-')));
  root = path.join(base, 'My & project');
  brain = path.join(root, '.2brain');
  fs.mkdirSync(root);
  const r = node([CLI, 'init', '.']);
  assert.equal(r.code, 0, r.err);
  write('core/identity.md', text('core/identity.md').replace('not-onboarded', 'skipped'));
});
afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

// ---------- installation stays in one folder ----------

test('init writes only inside the chosen folder and keeps existing files', () => {
  assert.deepEqual(fs.readdirSync(base), ['My & project']);
  assert.deepEqual(fs.readdirSync(root).sort(), ['.2brain', '.claude', '.codex', 'AGENTS.md', 'GEMINI.md']);
  assert.match(fs.readFileSync(path.join(root, 'GEMINI.md'), 'utf8'), /^@\.\/\.2brain\/INDEX\.md$/m);
  fs.writeFileSync(path.join(root, 'GEMINI.md'), 'my gemini rules');
  write(errors, 'my own text');
  fs.writeFileSync(path.join(root, 'AGENTS.md'), '# Mine\r\n\r\nKeep this.\r\n');
  assert.equal(node([CLI, 'init', '.']).code, 0);
  assert.equal(text(errors), 'my own text');
  assert.equal(fs.readFileSync(path.join(root, 'GEMINI.md'), 'utf8'), 'my gemini rules');
  const agents = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.match(agents, /^# Mine\r\n\r\nKeep this\.\r\n/);
  assert.equal(agents.split('## 2Brain').length, 2);
  node([CLI, 'init', '.']);
  assert.equal(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), agents);
});

test('init refuses the home folder', () => {
  const r = node([CLI, 'init', os.homedir()]);
  assert.equal(r.code, 1);
  assert.match(r.err, /project folder/);
});

test('install keeps other hooks and settings, twice changes nothing, uninstall removes only ours', () => {
  const settings = path.join(root, '.claude', 'settings.local.json');
  const other = { permissions: { allow: ['Bash(ls)'] }, hooks: { Stop: [{ hooks: [{ type: 'command', command: 'other-tool' }] }] } };
  fs.writeFileSync(settings, JSON.stringify(other));
  tool('install');
  const once = fs.readFileSync(settings, 'utf8');
  tool('install');
  assert.equal(fs.readFileSync(settings, 'utf8'), once);
  assert.equal(JSON.parse(once).hooks.Stop.length, 2);
  tool('uninstall');
  assert.deepEqual(JSON.parse(fs.readFileSync(settings, 'utf8')), other);
  assert.ok(!fs.existsSync(path.join(root, '.codex', 'hooks.json')));
  assert.ok(fs.existsSync(file(errors)));
});

test('install leaves a broken settings file alone', () => {
  const settings = path.join(root, '.claude', 'settings.local.json');
  fs.writeFileSync(settings, '{ broken');
  assert.match(tool('install').out, /not valid JSON/);
  assert.equal(fs.readFileSync(settings, 'utf8'), '{ broken');
});

test('hooks stay silent in any other folder', () => {
  tool('add', 'error', '--title', 'Avatar frame clipped', '--fix', 'reserve room');
  const other = path.join(base, 'other');
  fs.mkdirSync(other);
  for (const [event, extra] of [['session-start', {}], ['prompt', { prompt: 'avatar frame is clipped again' }], ['stop', { transcript_path: transcript(edit()) }]]) {
    const r = hook(event, { ...extra, cwd: other });
    assert.deepEqual([r.code, r.out, r.err], [0, '', ''], event);
  }
  assert.ok(!fs.existsSync(file('.hooks/log.jsonl')));
});

test('notes stay out of the project repository unless shared on purpose', () => {
  git('init', '-q');
  tool('install');
  assert.doesNotMatch(git('status', '--short', '-uall').stdout, /2brain|settings\.local|hooks\.json/);
  fs.writeFileSync(path.join(root, '.git', 'info', 'exclude'), '');
  tool('install', '--share');
  assert.match(git('status', '--short', '-uall').stdout, /\.2brain\/projects/);
  assert.doesNotMatch(git('status', '--short', '-uall').stdout, /settings\.local|hooks\.json/);
});

test('works in a Git worktree outside the folder', () => {
  git('init', '-q');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'x');
  const tree = path.join(base, 'tree');
  git('worktree', 'add', '-q', tree);
  assert.match(hook('session-start', { cwd: tree }).out, /How to use this memory/);
});

test('files from version 0.1 are brought up to date', () => {
  write('AI_INSTRUCTIONS.md', 'Search with `node 2brain/cli.mjs search "terms"`.');
  write('.gitignore', '.hooks/\n');
  fs.writeFileSync(path.join(root, 'AGENTS.md'), '# A\n\n## 2Brain\nWhen the user writes `/start 2brain` in any capitalization (including x), read things.\n\n## Next\n');
  node([CLI, 'init', '.']);
  assert.match(text('AI_INSTRUCTIONS.md'), /\.2brain\/brain\.mjs/);
  assert.match(text('.gitignore'), /\.backups\//);
  const agents = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.match(agents, /every session/);
  assert.match(agents, /## Next/);
  assert.equal(agents.split('## 2Brain').length, 2);
});

// ---------- session start ----------

test('session start loads rules, core, state and index within the limit', () => {
  write('core/preferences.md', `# P\n${'long preference line\n'.repeat(900)}`);
  for (const [agent, limit] of [['claude', 9500], ['codex', 8000]]) {
    const { out } = hook('session-start', {}, agent);
    assert.ok(out.length <= limit + 1, `${agent}: ${out.length}`);
    for (const part of ['ENGLISH keywords', 'core/preferences.md', '[cut: read the file', 'state.md', 'INDEX.md']) assert.ok(out.includes(part), part);
  }
});

test('onboarding is asked until it is done or skipped', () => {
  assert.doesNotMatch(hook('session-start').out, /Onboarding comes first/);
  write('core/identity.md', text('core/identity.md').replace('skipped', 'not-onboarded'));
  assert.match(hook('session-start').out, /Onboarding comes first/);
});

// ---------- recall in any language ----------

function seed() {
  tool('add', 'error', '--title', 'Avatar frame clipped in friend list', '--symptom', 'the frame is cut off', '--cause', 'drawn outside its bounds', '--fix', 'reserve size*3/2', '--aliases', 'çərçivə kəsilir, dost siyahısı');
  tool('add', 'error', '--title', 'OGG file missing', '--symptom', 'ffmpeg writes no OGG', '--cause', 'libvorbis is absent', '--fix', 'use libopus');
}

test('an entry is shown with its fix, once per session, and again after compaction', () => {
  seed();
  const ask = () => hook('prompt', { prompt: 'dost siyahısında avatar çərçivəsi kəsilir' }).out;
  assert.match(ask(), /reserve size\*3\/2/);
  assert.equal(ask(), '');
  hook('session-start', { source: 'compact' });
  assert.match(ask(), /reserve size\*3\/2/);
});

test('code names are found in every language', () => {
  seed();
  const prompts = ['файл OGG не создаётся, ошибка ffmpeg', 'OGG 파일이 안 만들어져요 ffmpeg', 'OGG文件没有生成，ffmpeg报错', 'ffmpeg لا ينشئ ملف OGG', 'ffmpegでOGGファイルが作成されない'];
  prompts.forEach((prompt, i) => assert.match(hook('prompt', { prompt, session_id: `l${i}` }).out, /libopus/, prompt));
});

test('when words of another language match nothing, the AI is told to search in English, at most three times', () => {
  seed();
  const outs = ['рамка обрезается в списке друзей', '친구 목록에서 테두리가 잘려요', '好友列表里边框被裁掉了怎么办', 'der Rahmen wird immer abgeschnitten'].map((prompt) => hook('prompt', { prompt }).out);
  outs.slice(0, 3).forEach((out) => assert.match(out, /search with English keywords/));
  assert.equal(outs[3], '');
});

test('aliases teach an entry the words of the user', () => {
  seed();
  const place = tool('search', 'avatar frame').out.match(/^(\S+?:\d+)/)[1];
  for (const words of ['рамка обрезается', '边框被裁掉, 好友列表', '테두리, 친구 목록']) assert.equal(tool('alias', place, words).code, 0);
  assert.match(tool('alias', place, 'рамка обрезается').out, /Already there/);
  assert.equal(text(errors).match(/^- Aliases:/gm).length, 1);
  ['почему рамка снова обрезается', '好友列表里边框被裁掉了', '친구 목록에서 테두리가 잘려요'].forEach((prompt, i) => assert.match(hook('prompt', { prompt, session_id: `a${i}` }).out, /reserve size/, prompt));
});

test('aliases work on list facts and on entries without an alias line', () => {
  write('knowledge/traps.md', `# Traps\n\n## List\n${['Alpha', 'Beta', 'Gamma'].map((n) => `- ${n}: ${`${n.toLowerCase()} fact `.repeat(25)}`).join('\n')}\n`);
  assert.equal(tool('alias', 'knowledge/traps.md:5', 'вторая').code, 0);
  assert.match(text('knowledge/traps.md').split('\n')[4], /^- Beta:.*\(also: вторая\)$/);
  assert.equal(tool('alias', 'knowledge/traps.md:4', 'x yz').code, 0);
  assert.equal(tool('alias', 'knowledge/traps.md:99', 'word').code, 1);
});

test('chat, commands, agent messages and bad input add nothing', () => {
  seed();
  for (const prompt of ['ok', '/compact avatar frame clipped', '<task-notification> avatar frame clipped', '']) assert.equal(hook('prompt', { prompt }).out, '');
  const r = node([file('brain.mjs'), 'hook', 'prompt'], { input: 'not json' });
  assert.deepEqual([r.code, r.out], [0, '']);
});

test('inbox, life, core and archive are never recalled; external entries are marked', () => {
  for (const dir of ['inbox', 'life', 'core', 'archive']) write(`${dir}/x.md`, `# Zeppelin docking ${dir}\n\nzeppelin docking procedure for the mast`);
  assert.doesNotMatch(hook('prompt', { prompt: 'zeppelin docking procedure mast' }).out, /mast\n|\.md/);
  tool('add', 'error', '--title', 'Zeppelin docking fails', '--fix', 'turn the mast', '--source', 'external');
  assert.match(hook('prompt', { prompt: 'zeppelin docking procedure mast' }).out, /\[external\]/);
});

// ---------- saving ----------

test('add inserts one entry, keeps the rest and Windows line endings', () => {
  write(errors, '# Errors\r\n\r\n## Old one\r\n- Fix: old\r\n');
  assert.equal(tool('add', 'error', '--title', 'New: one', '--fix', 'new').code, 0);
  const body = text(errors);
  assert.match(body, /^# Errors\r\n\r\n## \d{4}-\d\d-\d\d: New: one\r\n- Fix: new\r\n- Source: verified\r\n\r\n## Old one\r\n- Fix: old\r\n$/);
});

test('add refuses near duplicates, secrets, external lessons and paths outside', () => {
  seed();
  assert.match(tool('add', 'error', '--title', 'Avatar frame clipped in the friend list', '--fix', 'x').err, /Similar entry/);
  assert.match(tool('add', 'error', '--title', 'Key', '--fix', `API_KEY=${'a1'.repeat(12)}`).err, /secret/);
  assert.match(tool('add', 'lesson', '--title', 'T', '--right', 'x', '--source', 'external').err, /external/);
  assert.match(tool('new', '../out', '--title', 'T').err, /inside/);
  assert.match(tool('new', 'core/x', '--title', 'T', '--source', 'external').err, /core/);
  assert.doesNotMatch(text(errors), /API_KEY/);
});

test('new quotes titles that YAML would misread', () => {
  tool('new', 'knowledge/a', '--title', 'A: b');
  assert.match(text('knowledge/a.md'), /^---\ntitle: "A: b"\n/);
});

// ---------- the reminder ----------

test('no reminder without work, or when a note was already saved after it', () => {
  const stop = (...events) => hook('stop', { transcript_path: transcript(...events) }).code;
  assert.equal(stop(says('hi'), uses('Read', { file_path: 'a' }), uses('Bash', { command: 'ls 2>/dev/null' })), 0);
  assert.equal(stop(edit(), uses('Bash', { command: 'node "x/.2brain/brain.mjs" add error --title x' })), 0);
  assert.equal(stop(edit(), uses('Edit', { file_path: file(errors) })), 0);
  assert.equal(stop({ type: 'attachment', tools: [{ name: 'Edit' }] }), 0);
});

test('reminder after work, not in a loop, and again only when much more was done', () => {
  const events = [says('go'), edit()];
  const stop = (extra = {}) => hook('stop', { transcript_path: transcript(...events), ...extra });
  assert.equal(stop({ stop_hook_active: true }).code, 0);
  const first = stop();
  assert.equal(first.code, 2);
  assert.match(first.err, /Last session/);
  events.push(edit(), edit());
  assert.equal(stop().code, 0);
  for (let i = 0; i < 6; i++) events.push(edit());
  assert.equal(stop().code, 2);
});

test('reminder works with Codex transcripts', () => {
  const call = (input) => ({ type: 'response_item', payload: { type: 'custom_tool_call', name: 'exec', input } });
  const stop = (...events) => hook('stop', { transcript_path: transcript(...events), session_id: `c${events.length}` }, 'codex').code;
  assert.equal(stop(call('await tools.exec_command({cmd:"Get-Content a.md"})')), 0);
  assert.equal(stop(call('x'), call('tools.apply_patch("*** Begin Patch\n*** Update File: src/app.js\n@@")')), 2);
  assert.equal(stop(call('x'), call('*** Update File: src/app.js\n'), call('*** Update File: .2brain/projects/current/errors.md\n')), 0);
});

// ---------- doctor ----------

test('doctor repairs a header, can undo it, and never overwrites a later edit', () => {
  const broken = '---\ntitle: X: y\nsummary: ok\n---\n\n# X\n';
  write('knowledge/a.md', broken);
  tool('doctor', '--dry-run');
  assert.equal(text('knowledge/a.md'), broken);
  tool('doctor');
  assert.match(text('knowledge/a.md'), /title: "X: y"/);
  assert.match(tool('undo').out, /restored/);
  assert.equal(text('knowledge/a.md'), broken);
  tool('doctor');
  fs.appendFileSync(file('knowledge/a.md'), 'edited later\n');
  assert.equal(tool('undo').code, 1);
  assert.match(text('knowledge/a.md'), /edited later/);
});

test('doctor leaves correct headers alone, and a second run changes nothing', () => {
  const notes = { 'knowledge/a.md': '---\ntitle: "A: b"\nsummary: \'it: works\'\ntags:\n---\n\n# A\n', 'knowledge/b.md': '---\ntitle: Plain name\nsummary:\nstatus: active\n---\n\n# B\n' };
  for (const [name, body] of Object.entries(notes)) write(name, body);
  assert.match(tool('doctor').out, /Healthy/);
  for (const [name, body] of Object.entries(notes)) assert.equal(text(name), body);
  write('knowledge/c.md', '---\ntitle: C: d\n---\n\n# C\n');
  tool('doctor');
  const once = text('knowledge/c.md');
  assert.match(tool('doctor').out, /Healthy/);
  assert.equal(text('knowledge/c.md'), once);
});

test('doctor moves superseded entries of a long note to archive and loses nothing', () => {
  const entry = (n, status) => `## Decision ${n}\n- Decision: ${`word${n} `.repeat(900)}\n- Status: ${status}\n`;
  write('projects/current/decisions.md', `---\ntitle: D\n---\n\n# D\n\n${entry(1, 'active')}\n${entry(2, 'superseded')}\n${entry(3, 'active')}\n${entry(4, 'superseded by 3')}`);
  tool('doctor');
  const now = text('projects/current/decisions.md'), old = text('archive/projects/current/decisions.md');
  assert.deepEqual(now.match(/^## .*/gm), ['## Decision 1', '## Decision 3']);
  assert.deepEqual(old.match(/^## .*/gm), ['## Decision 2', '## Decision 4']);
  assert.doesNotMatch(tool('search', 'word2').out, /archive/);
  assert.match(tool('search', 'word2', '--all').out, /\[outdated\]/);
  tool('undo');
  assert.equal(text('projects/current/decisions.md').match(/^## .*/gm).length, 4);
  assert.ok(!fs.existsSync(file('archive/projects/current/decisions.md')));
});

test('doctor reports what it must not decide itself', () => {
  write('knowledge/a.md', `---\ntitle: Same name here\nverified: 2020-01-01\n---\n[[gone/note]]\npassword = "hunter2-hunter2"\n`);
  write('knowledge/b.md', '---\ntitle: Same name here\n---\nx\n');
  write(errors, '# E\n\n## 2026-01-01: login loop on phone\n- Fix: a\n\n## 2026-02-01: login loop on phone\n- Fix: b\n');
  const before = text('knowledge/a.md');
  const r = tool('doctor');
  assert.equal(r.code, 1);
  for (const part of ['dead link', 'not checked for 90 days', 'duplicate notes', 'duplicate entries', 'possible']) assert.ok(r.out.includes(part), part);
  assert.equal(text('knowledge/a.md'), before);
});

test('doctor shows hook errors and hooks that point elsewhere', () => {
  fs.mkdirSync(file('.hooks'), { recursive: true });
  fs.writeFileSync(file('.hooks/log.jsonl'), `${JSON.stringify({ t: new Date().toISOString(), event: 'prompt', error: 'boom' })}\nhalf a li`);
  const settings = path.join(root, '.claude', 'settings.local.json');
  fs.writeFileSync(settings, fs.readFileSync(settings, 'utf8').replaceAll('My & project', 'Old place'));
  const { out } = tool('doctor');
  assert.match(out, /boom/);
  assert.match(out, /out of date/);
});

test('the daily check runs once a day and speaks only when something is wrong', () => {
  assert.doesNotMatch(hook('session-start').out, /upkeep|Tell the user/);
  write('knowledge/a.md', '# A\n[[gone]]\n');
  assert.doesNotMatch(hook('session-start').out, /dead link/);
  fs.rmSync(file('.hooks/doctor.json'));
  assert.match(hook('session-start').out, /dead link/);
});

test('the log holds no prompt text', () => {
  seed();
  hook('prompt', { prompt: 'avatar frame clipped for customer Zebediah' });
  assert.match(text('.hooks/log.jsonl'), /"event":"prompt"/);
  assert.doesNotMatch(text('.hooks/log.jsonl'), /Zebediah|avatar/);
});

test('eval counts hits, misses and silence', () => {
  seed();
  write('recall-cases.json', JSON.stringify([{ prompt: 'avatar frame clipped', expect: ['errors.md#reserve size'] }, { prompt: 'write me a poem', expect: [] }, { prompt: 'quantum flux', expect: ['errors.md#x'] }]));
  assert.match(tool('eval').out, /Found: {2}1\/2\nSilent: 1\/1/);
});

// ---------- a brain with its own repository ----------

test('sync touches only the memory repository, blocks secrets and never the project', () => {
  assert.match(tool('sync').err, /not a Git repository/);
  git('init', '-q');
  spawnSync('git', ['init', '-q'], { cwd: brain });
  for (const [k, v] of [['user.name', 't'], ['user.email', 't@t']]) spawnSync('git', ['config', k, v], { cwd: brain });
  write('knowledge/s.md', `token: ${'ab12'.repeat(6)}\n`);
  assert.match(tool('sync').err, /Blocked/);
  fs.rmSync(file('knowledge/s.md'));
  assert.match(tool('sync').out, /Committed locally/);
  assert.equal(git('log', '--oneline').stdout, '');
});
