// 공개판: 녹화한 판에서 사람 역할의 답을 찾는다
(function () {
  const $ = q => document.querySelector(q), { draw, votes, el } = window.Room;
  let at = 0, pick = null, log = [];
  const found = r => r.votes.filter(v => v.seat === r.human).length;

  function score() {
    const n = log.length, me = log.filter(x => x.ok).length;
    $('#score').textContent = `${Math.min(at + 1, ROUNDS.length)} / ${ROUNDS.length}판` + (n ? ` · 맞힌 판 ${me}` : '');
  }
  function show(focus) {
    const r = ROUNDS[at], open = pick !== null;
    $('#q').textContent = r.q;
    $('#lead').textContent = open ? '빨간 밑줄은 AI가 의심스럽다고 짚은 부분입니다.' : at || log.length ? '사람 역할의 답이라고 생각하는 말풍선을 누르세요.' : '셋은 AI가 쓴 답이고 하나는 사람 역할의 답입니다. 사람 역할이라고 생각하는 말풍선을 누르세요. 사람 역할의 답도 진짜 사람이 아니라 Claude가 썼습니다.';
    draw($('#room'), { answers: r.answers, label: open ? r.names : null, votes: r.votes, human: r.human, open, pick, onPick: open ? null : choose });
    for (const q of ['#verdict', '#votes', '#next', '#stop']) $(q).hidden = !open;
    $('#end').hidden = true;
    if (open) {
      const n = found(r), all = r.votes.length, ok = pick === r.human;
      $('#verdict').textContent = (ok ? '맞히셨습니다. ' : `아닙니다. 사람 역할은 ${r.human + 1}번이었습니다. `) + (n === 0 ? 'AI는 아무도 찾지 못했습니다.' : n === all ? `AI ${all === 3 ? '셋도 모두' : `${all}개도 모두`} 찾았습니다.` : `AI 셋 중 ${n === 1 ? '하나' : '둘'}만 찾았습니다.`);
      votes($('#votes'), r.votes, r.names, r.human);
      $('#stop').hidden = at + 1 >= ROUNDS.length; $('#next').textContent = at + 1 < ROUNDS.length ? '다음 판' : '결과 보기';
    }
    score();
    if (focus) (open ? $('#verdict') : $('#q')).focus({ preventScroll: true });
  }
  function choose(i) { pick = i; log.push({ i: at, ok: i === ROUNDS[at].human }); show(true); }
  function end() {
    const box = $('#end'), n = log.length, me = log.filter(x => x.ok).length, V = log.map(x => ROUNDS[x.i]).flatMap(r => r.votes.map(v => ({ ...v, hit: v.seat === r.human }))), hit = V.filter(v => v.hit).length, pc = x => Math.round(x * 100) + '%';
    for (const q of ['#verdict', '#votes', '#next', '#stop']) $(q).hidden = true;
    $('#q').textContent = `${n}판 중 ${me}판을 맞히셨습니다`; $('#lead').textContent = `아무렇게나 골라도 넷 중 하나, ${pc(1 / 4)}는 맞습니다.`;
    box.replaceChildren(el('h3', '', '나와 AI')); const t = el('table'), b = el('tbody'); t.append(b);
    const row = (...c) => { const tr = el('tr'); c.forEach((x, i) => tr.append(el(i ? 'td' : 'th', '', x))); b.append(tr); };
    row('나', `${me} / ${n} (${pc(me / n)})`, `우연이면 ${pc(1 / 4)}`); row('같은 판에서 AI 셋의 표', `${hit} / ${V.length} (${pc(hit / V.length)})`, `우연이면 ${pc(1 / 3)}. 자기 답은 빼고 셋 중에서 고릅니다`);
    box.append(t); const again = el('button', 'go', '처음부터 다시'); again.type = 'button'; again.style.marginTop = '22px'; again.onclick = () => { at = 0; pick = null; log = []; show(true); scrollTo(0, 0); }; box.append(again);
    box.hidden = false; draw($('#room'), { answers: [], human: log[n - 1] && ROUNDS[log[n - 1].i].human, open: true, bare: true }); $('#q').focus({ preventScroll: true }); scrollTo(0, 0);
  }
  $('#next').onclick = () => { if (at + 1 >= ROUNDS.length) return end(); at++; pick = null; show(true); scrollTo(0, 0); };
  $('#stop').onclick = end;
  for (const s of HOW) $('#how').append(el('p', '', s));
  // 아티팩트가 새 판으로 바뀌어도 하던 자리를 잇는다
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) { try { hot.snapshot(() => ({ at, pick, log })); hot.ready && hot.ready(s => { if (s && Number.isInteger(s.at) && s.at >= 0 && s.at < ROUNDS.length && Array.isArray(s.log)) { at = s.at; pick = Number.isInteger(s.pick) ? s.pick : null; log = s.log; show(); } }); } catch (e) { /* 없어도 된다 */ } }
  show();
  window.__room = () => ({ at, pick, log, human: ROUNDS[at].human });
})();
