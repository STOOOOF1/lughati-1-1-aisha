// حفظ محلي فقط. يقرأ «lughati-progress» القديم مرة واحدة ولا يعدّله.
function createSave(storage, onFail = () => {}) {
  const key = 'lughati-progress-v2', old = 'lughati-progress';
  const number = (value, low, high, fallback) => Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
  const blank = {name: '', done: 0, letters: {}, words: [], quills: [], wear: {}, intro: false, flew: false};
  const data = {v: 2, ...structuredCopy(blank), quality: 1, muted: false, voiceLevel: 95, natureLevel: 52, effectsLevel: 70, calm: null};
  let failed = false;
  function structuredCopy(value) { return JSON.parse(JSON.stringify(value)); }
  function read(name) {
    try { const value = JSON.parse(storage().getItem(name) || 'null'); return value && typeof value === 'object' ? value : null; } catch { return null; }
  }
  const saved = read(key), legacy = !saved && read(old);
  if (saved) Object.assign(data, saved);
  else if (legacy) {
    data.name = String(legacy.name || '');
    data.done = data.name ? Engine.countFrom(legacy.stage, legacy.index) : 0;
    data.intro = data.done > 0;
    for (const field of ['quality', 'muted', 'voiceLevel', 'natureLevel']) if (legacy[field] !== undefined) data[field] = legacy[field];
  }
  data.done = Math.round(number(data.done, 0, Engine.total, 0));
  data.quality = Math.round(number(data.quality, 0, 2, 1));
  data.voiceLevel = number(data.voiceLevel, 0, 100, 95);
  data.natureLevel = number(data.natureLevel, 0, 100, 52);
  data.effectsLevel = number(data.effectsLevel, 0, 100, 70);
  function write(changes) {
    Object.assign(data, changes);
    try { storage().setItem(key, JSON.stringify(data)); }
    catch { if (!failed) { failed = true; onFail(); } }
  }
  if (legacy) write({});
  return {
    data, write,
    // يُحفظ النشاط مرة واحدة فقط، وبترتيبه.
    complete(task) {
      if (task.n !== data.done) return false;
      write({done: data.done + 1});
      return true;
    },
    reset(name) { write({...structuredCopy(blank), name}); },
  };
}
