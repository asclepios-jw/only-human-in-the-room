// 공개판: 녹화한 판에서 사람 역할의 답을 찾는다
(function () {
  const $ = q => document.querySelector(q), { draw, votes, el } = window.Room;
  const SIZE = 10, found = r => r.votes.filter(v => v.seat === r.human).length, short = r => r.answers.reduce((k, a, i) => a.length < r.answers[k].length ? i : k, 0) === r.human;
  // 한 번에 열 판. 어려움은 녹화한 AI 셋 가운데 몇이 찾았는지로 나눈다
  const LEVEL = { mix: () => true, hard: r => found(r) < 2, easy: r => found(r) >= 2 };
  let list = [], at = 0, pick = null, log = [], seen = [];
  function deal(level) {
    const pool = ROUNDS.map((r, i) => i).filter(i => LEVEL[level](ROUNDS[i])); let left = pool.filter(i => !seen.includes(i));
    if (left.length < Math.min(SIZE, pool.length)) { seen = seen.filter(i => !pool.includes(i)); left = pool; }
    list = left.slice(0, SIZE); seen.push(...list); at = 0; pick = null; log = [];
  }
  function score() {
    const n = log.length, me = log.filter(x => x.ok).length;
    $('#score').textContent = `${at + 1} / ${list.length}판` + (n ? ` · 맞힌 판 ${me}` : '');
  }
  function show(focus) {
    const r = ROUNDS[list[at]], open = pick !== null;
    $('#q').textContent = r.q;
    $('#lead').textContent = open ? '빨간 밑줄은 AI가 의심스럽다고 짚은 부분입니다.' : at || log.length ? '사람 역할의 답이라고 생각하는 말풍선을 누르세요.' : '셋은 AI가 쓴 답이고 하나는 사람 역할의 답입니다. 사람 역할이라고 생각하는 말풍선을 누르세요. 사람 역할의 답도 진짜 사람이 아니라 Claude가 썼습니다.';
    draw($('#room'), { answers: r.answers, label: open ? r.names : null, votes: r.votes, human: r.human, open, pick, onPick: open ? null : choose });
    for (const q of ['#verdict', '#votes', '#next', '#stop']) $(q).hidden = !open; $('#why').hidden = !(open && r.why);
    $('#end').hidden = true;
    if (open) {
      const n = found(r), all = r.votes.length, ok = pick === r.human;
      $('#verdict').textContent = (ok ? '맞히셨습니다. ' : `아닙니다. 사람 역할은 ${r.human + 1}번이었습니다. `) + (n === 0 ? 'AI는 아무도 찾지 못했습니다.' : n === all ? `AI ${all === 3 ? '셋도 모두' : `${all}개도 모두`} 찾았습니다.` : `AI 셋 중 ${n === 1 ? '하나' : '둘'}만 찾았습니다.`);
      votes($('#votes'), r.votes, r.names, r.human);
      if (r.why) $('#why').textContent = `되짚기: 사람 역할의 답에서 “${r.why.cut}”를 빼고 다시 물으면, AI 셋이 준 의심 점수가 100점 가운데 평균 ${r.why.from}점에서 ${r.why.to}점으로 바뀝니다.`;
      $('#stop').hidden = at + 1 >= list.length; $('#next').textContent = at + 1 < list.length ? '다음 판' : '결과 보기';
    }
    score();
    if (focus) (open ? $('#verdict') : $('#q')).focus({ preventScroll: true });
  }
  function choose(i) { pick = i; log.push({ i: list[at], ok: i === ROUNDS[list[at]].human }); show(true); }
  function end() {
    const box = $('#end'), n = log.length, R = log.map(x => ROUNDS[x.i]), sum = a => a.reduce((x, y) => x + y, 0), me = log.filter(x => x.ok).length, V = sum(R.map(r => r.votes.length)), hit = sum(R.map(found)), S = R.filter(short).length, pc = x => Math.round(x * 100) + '%';
    for (const q of ['#verdict', '#votes', '#why', '#next', '#stop']) $(q).hidden = true;
    const net = (k, n, c) => Math.round((k / n - c) / (1 - c) * 100), mine = net(me, n, 1 / 4), ai = net(hit, V, 1 / 3);
    $('#q').textContent = `${n}판 중 ${me}판을 맞히셨습니다`; $('#lead').textContent = mine > ai ? '같은 판에서 AI들보다 잘 찾으셨습니다.' : mine < ai ? '같은 판에서 AI들이 더 잘 찾았습니다.' : '같은 판에서 AI들과 똑같이 찾으셨습니다.';
    const t = el('table'), h = el('thead'), b = el('tbody'); t.append(h, b); const row = (P, ...c) => { const tr = el('tr'); c.forEach((x, i) => tr.append(el(P === h || !i ? 'th' : 'td', '', x))); P.append(tr); };
    row(h, '누가', '맞힌 것', '우연을 뺀 점수'); row(b, '나', `${me} / ${n} (${pc(me / n)})`, `${mine}점`); row(b, 'AI 셋의 표', `${hit} / ${V} (${pc(hit / V)})`, `${ai}점`); row(b, '가장 짧은 답만 찍기', `${S} / ${n} (${pc(S / n)})`, `${net(S, n, 1 / 4)}점`);
    box.replaceChildren(el('h3', '', '나와 AI'), t, el('p', 'soft', '0점은 아무렇게나 찍은 것과 같고 100점은 모두 맞힌 것입니다. 0점보다 낮으면 찍는 것만 못한 것입니다. AI는 자기 답을 빼고 셋 중에서 고르므로 우연히 맞힐 확률이 33%이고, 나머지는 25%입니다.'));
    const K = ['편한', '흉내'].map(k => log.filter(x => ROUNDS[x.i].kind === k)); if (K.every(x => x.length)) box.append(el('p', '', `툭 쓴 답은 ${K[0].length}판 중 ${K[0].filter(x => x.ok).length}판, AI인 척한 답은 ${K[1].length}판 중 ${K[1].filter(x => x.ok).length}판을 맞히셨습니다.`));
    const act = el('div', 'act'); for (const [level, name, cls] of [['mix', '열 판 더', 'go'], ['hard', 'AI들이 놓친 판만', 'plain'], ['easy', 'AI들이 찾은 판만', 'plain']]) { const b = el('button', cls, name); b.type = 'button'; b.onclick = () => { deal(level); show(true); scrollTo(0, 0); }; act.append(b); }
    box.append(act); box.hidden = false; draw($('#room'), { answers: [], human: n ? R[n - 1].human : 0, open: true, bare: true }); $('#q').focus({ preventScroll: true }); scrollTo(0, 0);
  }
  $('#next').onclick = () => { if (at + 1 >= list.length) return end(); at++; pick = null; show(true); scrollTo(0, 0); };
  $('#stop').onclick = end;
  for (const s of HOW) $('#how').append(el('p', '', s));
  // 아티팩트가 새 판으로 바뀌어도 하던 자리를 잇는다
  const hot = window.claude && window.claude.hot;
  const good = s => s && Array.isArray(s.list) && s.list.length && s.list.every(i => ROUNDS[i]) && s.list[s.at] >= 0 && Array.isArray(s.log) && s.log.every(x => ROUNDS[x.i]) && Array.isArray(s.seen);
  if (hot && hot.snapshot) { try { hot.snapshot(() => ({ list, at, pick, log, seen })); hot.ready && hot.ready(s => { if (good(s)) { ({ list, at, log, seen } = s); pick = Number.isInteger(s.pick) ? s.pick : null; show(); } }); } catch (e) { /* 없어도 된다 */ } }
  deal('mix');
  show();
  window.__room = () => ({ at, pick, log, human: ROUNDS[list[at]].human, list });
})();
