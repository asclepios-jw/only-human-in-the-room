// 소파에 앉은 네 상자를 그린다. 공개판과 로컬판이 함께 쓴다.
(function () {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const tilt = [-3, 2, -1, 3], cloth = ['#2f5d62', '#4a5a78', '#6b6a3a', '#5d4a5e'];
  // 네 사람 모두 같은 상자를 쓴다. 정체가 드러나면 사람만 상자를 벗는다
  const body = i => `<svg class="who" viewBox="0 0 200 230" aria-hidden="true">
<path d="M34 230V176c0-24 20-38 44-40h44c24 2 44 16 44 40v54z" fill="${cloth[i]}"/>
<path d="M62 230v-42M138 230v-42" stroke="#1d2526" stroke-opacity=".35" stroke-width="3" fill="none"/>
<g class="face"><rect x="88" y="112" width="24" height="34" fill="#e2ab85"/><path d="M80 138q20 16 40 0v8q-20 16-40 0z" fill="${cloth[i]}"/>
<ellipse cx="100" cy="86" rx="33" ry="38" fill="#eebb95"/><path d="M64 88c-6-46 20-56 40-54 26 2 38 22 32 52-6-14-12-22-20-26-14 8-34 8-44 6-4 6-6 12-8 22z" fill="#2b201b"/>
<circle cx="88" cy="90" r="3.6" fill="#1d2526"/><circle cx="113" cy="90" r="3.6" fill="#1d2526"/><path d="M90 107q11 8 21-1" stroke="#1d2526" stroke-width="3" fill="none" stroke-linecap="round"/></g>
<g class="box"><g transform="rotate(${tilt[i]} 100 90)"><path d="M48 36l12-14h92l-12 14z" fill="#e0b57d"/><path d="M140 36l12-14v96l-12 16z" fill="#97683a"/><rect x="48" y="36" width="92" height="98" fill="#c9965b"/>
<path d="M86 36l9-14h12l-8 14v20H86z" fill="#efdcb8" fill-opacity=".85"/><path d="M48 128h92M52 36v98" stroke="#97683a" stroke-opacity=".45" stroke-width="2"/>
<rect x="62" y="70" width="24" height="13" fill="#1d1512"/><rect x="102" y="70" width="24" height="13" fill="#1d1512"/><g class="lamp"><circle cx="74" cy="76.500" r="4"/><circle cx="114" cy="76.500" r="4"/></g>
<text x="94" y="121" text-anchor="middle">${i + 1}</text></g></g></svg>`;

  // 답에서 AI가 의심스럽다고 옮긴 부분에 빨간 줄을 긋는다
  function marked(p, text, quotes) {
    const on = new Array(text.length).fill(false);
    for (const q of quotes) { const k = q ? text.indexOf(q) : -1; if (k >= 0) on.fill(true, k, k + q.length); }
    for (let i = 0; i < text.length;) { let j = i; while (j < text.length && on[j] === on[i]) j++; p.append(on[i] ? el('mark', '', text.slice(i, j)) : text.slice(i, j)); i = j; }
  }

  // s: {answers:[글|null], label:[이름 줄], votes:[{voter,seat,quote}], human, open, pick, onPick, slot:{자리:요소}}
  function draw(root, s) {
    root.replaceChildren(); root.classList.toggle('open', !!s.open); root.classList.toggle('bare', !!s.bare);
    for (let i = 0; i < 4; i++) {
      const seat = el('div', 'seat' + (s.open ? (i === s.human ? ' human' : ' ai') : '') + (s.pick === i ? ' picked' : ''));
      const b = el(s.onPick ? 'button' : 'div', 'say'); if (s.onPick) { b.type = 'button'; b.onclick = () => s.onPick(i); b.setAttribute('aria-label', `${i + 1}번: ${s.answers[i]}`); }
      if (s.slot && s.slot[i]) { if (s.answers[i] != null) b.append(el('p', 'past', s.answers[i])); b.append(s.slot[i]); }
      else if (s.answers[i] == null) { b.classList.add('wait'); b.append(el('span', '', (s.waiting && s.waiting[i]) || '쓰는 중')); }
      else for (const [k, line] of s.answers[i].split('\n').entries()) { const p = el('p', k ? 'again' : ''); marked(p, line, (s.open || s.marks) && s.votes ? s.votes.filter(v => v.seat === i).map(v => v.quote) : []); b.append(p); }
      // 받은 표를 바를 정(正) 자를 쓰듯 한 획씩 긋는다
      const n = (s.open || s.marks) && s.votes ? s.votes.filter(v => v.seat === i).length : 0;
      if (n) { const t = el('span', 'tally'); t.innerHTML = `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="${['M5 6H30', 'M17 6V30', 'M17 17H28'].slice(0, n).join('')}"/></svg>`; t.append(el('span', 'sr', `${n}표`)); b.append(t); }
      const w = el('div', 'body'); w.innerHTML = body(i);
      const tag = el('div', 'tag', s.label && s.label[i] || ''); tag.hidden = !tag.textContent;
      if (s.bare) seat.append(w); else seat.append(b, w, tag);
      root.append(seat);
    }
  }

  // AI마다 누구를 왜 골랐는지
  function votes(root, list, names, human) {
    root.replaceChildren();
    for (const v of list) {
      const li = el('li', v.seat === human ? 'hit' : ''), h = el('h3'); h.append(el('span', '', names[v.voter] || 'AI'), v.seat == null ? ' 기권' : ` ${v.seat + 1}번을 지목`);
      li.append(h); if (v.reason) li.append(el('p', '', v.reason)); if (v.reason === null) li.append(el('p', 'soft', '이유를 쓰는 중입니다.')); if (v.clue) li.append(el('p', 'clue', '단서: ' + v.clue)); if (v.seat == null) li.append(el('p', '', '정해진 형식으로 답하지 못했습니다.')); root.append(li);
    }
  }
  window.Room = { draw, votes, el };
})();
