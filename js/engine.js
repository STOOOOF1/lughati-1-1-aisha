// منطق الأنشطة بلا DOM ولا رسم: تستخدمه الواجهتان ثلاثية وثنائية الأبعاد والاختبارات.
const Engine = (() => {
  const tasks = [];
  stations.forEach((station, stage) => station.tasks.forEach((q, index) =>
    tasks.push({id: (stage + 1) + '-' + (index + 1), stage, index, n: tasks.length, q})));
  const total = tasks.length, threshold = .65, praise = ['ok', 'great', 'right', 'excellent'];
  const firstOf = stage => stage >= stations.length ? total : tasks.findIndex(t => t.stage === stage);
  // «done» عدد الأنشطة المكتملة بالترتيب، ومنه تُستنتج المحطة والفهرس.
  function locate(done) {
    const task = tasks[done];
    return task ? {stage: task.stage, index: task.index} : {stage: stations.length, index: 0};
  }
  function countFrom(stage, index) {
    if (!(stage >= 0)) return 0;
    if (stage >= stations.length) return total;
    return firstOf(stage) + Math.max(0, Math.min(index | 0, stations[stage].tasks.length - 1));
  }
  function shuffle(list, random) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function attempt(task, random = Math.random) {
    const q = task.q, choices = q.ordered ? [...q.choices] : shuffle(q.choices, random);
    let part = 0, solved = false;
    function win() {
      solved = true;
      const reply = q.reply || [praise[(task.index + task.stage) % 4]];
      return {status: 'solved', part, result: q.result, audio: q.sequence ? [q.sequence.at(-1), ...reply] : reply};
    }
    return {
      task, choices,
      get part() { return part; },
      get solved() { return solved; },
      submit(answer) {
        if (solved || q.trace) return {status: 'locked', audio: []};
        if (answer !== (q.sequence ? q.answer[part] : q.answer)) return {status: 'wrong', hint: q.hint, audio: q.retry};
        if (q.sequence && ++part < q.answer.length) return {status: 'part', part, audio: [q.sequence[part - 1]]};
        return win();
      },
      submitTrace(fraction) {
        if (solved || !q.trace) return {status: 'locked', audio: []};
        return fraction >= threshold ? win() : {status: 'short', audio: []};
      },
    };
  }
  // نسبة ما غطّاه القلم من نقاط نموذج الكتابة، مع وصل العينات المتباعدة.
  function coverage(points, radius = 25) {
    const hit = new Uint8Array(points.length);
    let count = 0, last = null;
    return {
      get fraction() { return points.length ? count / points.length : 0; },
      lift() { last = null; },
      mark(x, y) {
        const from = last || {x, y}, n = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 12));
        for (let i = 1; i <= n; i++) {
          const px = from.x + (x - from.x) * i / n, py = from.y + (y - from.y) * i / n;
          points.forEach((p, k) => {
            if (!hit[k] && (px - p.x) ** 2 + (py - p.y) ** 2 < radius ** 2) { hit[k] = 1; count++; }
          });
        }
        last = {x, y};
        return this.fraction;
      },
    };
  }
  return {tasks, total, threshold, firstOf, locate, countFrom, attempt, coverage};
})();
