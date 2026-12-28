import { DEFAULT_VOICE, VOICES } from './voices.js';

const $ = (id) => document.getElementById(id);
const send = (type, extra = {}) => browser.runtime.sendMessage({ type, ...extra });

const ICONS = {
  play: 'M8 5v14l11-7z',
  pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
  busy: 'M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6z',
};
const icon = (name) => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
};
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const settings = await browser.storage.local.get({ voice: DEFAULT_VOICE, speed: 1 });
const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

// ---- Voices ---------------------------------------------------------------

const filter = { accent: '', gender: '' };

const showCurrentVoice = () => {
  const voice = VOICES.find((v) => v.key === settings.voice);
  $('current-voice').textContent = voice ? `${voice.name} · ${voice.accent}` : '';
};

const choose = (key) => {
  settings.voice = key;
  browser.storage.local.set({ voice: key });
  for (const item of $('voice-list').children) {
    const selected = item.dataset.key === key;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-selected', String(selected));
  }
  showCurrentVoice();
};

const previewButton = (voice) => {
  const button = el('button', { className: 'play', title: `Hear ${voice.name}` }, icon('play'));
  button.addEventListener('click', async (event) => {
    event.stopPropagation();
    if (button.classList.contains('busy')) return;
    button.classList.add('busy');
    button.replaceChildren(icon('busy'));
    const result = await send('preview', { voice: voice.key });
    button.classList.remove('busy');
    button.replaceChildren(icon('play'));
    if (!result?.ok) say(`Could not play ${voice.name}: ${result?.error ?? 'unknown error'}`, true);
  });
  return button;
};

const renderVoices = () => {
  const list = $('voice-list');
  list.replaceChildren(
    ...VOICES.filter(
      (v) => (!filter.accent || v.accent === filter.accent) && (!filter.gender || v.gender === filter.gender),
    ).map((voice) => {
      const selected = voice.key === settings.voice;
      const item = el(
        'li',
        { className: `voice${selected ? ' selected' : ''}`, role: 'option' },
        el('span', { className: 'radio' }),
        el(
          'span',
          { className: 'voice-name' },
          el('strong', { textContent: voice.name }),
          el('span', { className: 'voice-meta', textContent: `${voice.accent} · ${voice.gender}` }),
        ),
        el('span', {
          className: `grade${voice.grade.startsWith('A') || voice.grade.startsWith('B') ? ' top' : ''}`,
          textContent: voice.grade,
          title: 'Quality grade from the Kokoro model card',
        }),
        previewButton(voice),
      );
      item.dataset.key = voice.key;
      item.setAttribute('aria-selected', String(selected));
      item.addEventListener('click', () => choose(voice.key));
      return item;
    }),
  );
};

for (const group of document.querySelectorAll('.chips')) {
  group.addEventListener('click', (event) => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    for (const other of group.children) other.classList.toggle('active', other === chip);
    filter[group.dataset.filter] = chip.dataset.value;
    renderVoices();
  });
}

renderVoices();
showCurrentVoice();
document.querySelector('.voice.selected')?.scrollIntoView({ block: 'center' });

// ---- Speed ----------------------------------------------------------------

const showSpeed = () => {
  $('speed-out').textContent = `${Number($('speed').value).toFixed(2)}×`;
};
$('speed').value = settings.speed;
showSpeed();
$('speed').addEventListener('input', showSpeed);
$('speed').addEventListener('change', () => browser.storage.local.set({ speed: Number($('speed').value) }));

// ---- Reading --------------------------------------------------------------

let messageUntil = 0;
const say = (text, bad = false) => {
  $('message').textContent = text;
  $('message').classList.toggle('bad', bad);
  $('message').hidden = !text;
  messageUntil = Date.now() + 4000;
};

$('read').addEventListener('click', async () => {
  const result = await send('read');
  if (!result?.ok) say('Select some text on the page first.');
});
$('pause').addEventListener('click', () => send('pause').then(refresh));
$('stop').addEventListener('click', () => send('stop').then(refresh));
$('forget').addEventListener('click', () => send('forget-page', { url: tab?.url }).then(refresh));

// ---- Status ---------------------------------------------------------------

const setStatus = (kind, text) => {
  $('status').className = `status ${kind}`;
  $('status').lastElementChild.textContent = text;
};

const RESTART_NOTICE_MS = 10 * 60_000;

async function refresh() {
  const status = await send('status', { url: tab?.url }).catch(() => null);
  if (!status) return;
  const { model, reading, saved, lastRestart, lastStart } = status;
  $('timing').textContent = lastStart === null ? '' : `Last read started after ${lastStart.toFixed(2)} s`;

  let note = '';
  if (model.phase === 'loading') {
    setStatus(
      'loading',
      model.progress > 0 && model.progress < 1
        ? `Downloading model ${Math.floor(model.progress * 100)}%`
        : 'Loading model…',
    );
  } else if (model.phase === 'error') {
    setStatus('error', 'Error');
    note = model.error;
  } else if (model.phase === 'ready') {
    const gpu = model.device === 'webgpu';
    const speed = model.realtime ? ` · ${model.realtime.toFixed(1)}×` : '';
    setStatus(gpu ? 'ready' : 'cpu', `${gpu ? 'GPU' : 'CPU (slow)'}${speed}`);
    $('status').title = model.realtime
      ? `The voice is made ${model.realtime.toFixed(1)}× faster than it plays`
      : '';
    if (!gpu) note = `Running on the CPU: ${model.gpuProblem}`;
    else if (model.realtime && model.realtime < 1.1) {
      note = 'The voice is made barely faster than it plays, so reading waits between sentences.';
    }
  } else {
    setStatus('', 'Starting…');
  }
  if (lastRestart && Date.now() - lastRestart.at < RESTART_NOTICE_MS) {
    note = `Restarted after a GPU problem (${lastRestart.reason}).`;
  }
  if (reading?.error) note = `Skipped a sentence: ${reading.error}`;
  if (Date.now() > messageUntil) {
    $('message').textContent = note;
    $('message').classList.toggle('bad', model.phase === 'error');
    $('message').hidden = !note;
  }

  $('pause').hidden = $('stop').hidden = $('progress').hidden = !reading;
  if (reading) {
    $('pause').replaceChildren(icon(reading.paused ? 'play' : 'pause'));
    $('pause').title = reading.paused ? 'Resume' : 'Pause';
    $('bar-fill').style.width = `${(reading.at / reading.total) * 100}%`;
    $('progress-text').textContent = `${reading.at} / ${reading.total}${reading.paused ? ' · paused' : ''}`;
  }

  $('saved').textContent = saved
    ? `${saved} ${saved === 1 ? 'sentence' : 'sentences'} saved for this page`
    : 'Nothing saved for this page yet';
  $('forget').hidden = !saved;
}

refresh();
setInterval(refresh, 400);

// ---- Shortcuts ------------------------------------------------------------

const commands = Object.fromEntries((await browser.commands.getAll()).map((c) => [c.name, c.shortcut]));
$('shortcuts').textContent = [
  commands['read-selection'] && `${commands['read-selection']} read / pause`,
  commands['stop-reading'] && `${commands['stop-reading']} stop`,
]
  .filter(Boolean)
  .join(' · ');
