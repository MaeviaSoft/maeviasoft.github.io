// Pick a world, and the small 1-2-3 game. Saves nothing and sends nothing.
{
const all = (q, from = document) => [...from.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

// Worlds: the page, the phone and the small game all change together
let moving = false;
function choose(key) {
  const picked = document.querySelector(`.pick [data-world="${key}"]`);
  root.dataset.world = key;
  all('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.world === key));
  all('.stage .buddy').forEach(b => b.style.setProperty('--row', picked.querySelector('.buddy').style.getPropertyValue('--row')));
  all('.worlds').forEach(w => {
    w.querySelector('.name').textContent = picked.dataset.name;
    const picture = w.querySelector('.screen img');
    picture.src = `clips/${key}.jpg`; picture.alt = `Gameplay in the ${picked.dataset.name} world`;
    all('video', w).forEach(v => v.remove());
    if (moving && w.offsetParent) film(w, key);
  });
}
function film(w, key) {
  const v = document.createElement('video');
  Object.assign(v, {muted: true, loop: true, playsInline: true, controls: true, src: `clips/${key}.mp4`});
  v.setAttribute('aria-label', 'Gameplay clip');
  w.querySelector('.screen').append(v);
  v.play().catch(() => {});
}
all('.pick button').forEach(b => b.addEventListener('click', () => choose(b.dataset.world)));
all('.watch').forEach(b => b.addEventListener('click', () => {
  moving = true;
  all('.watch').forEach(x => x.hidden = true);
  film(b.closest('.worlds'), root.dataset.world || 'neon');
}));

// The small game
const stage = document.querySelector('.stage');
if (stage) {
  const part = q => stage.querySelector(q);
  const field = part('.field'), buddy = part('.buddy'), cover = part('.cover'), result = part('.result');
  const go = part('.go'), bar = part('.time i'), soundButton = part('.sound');
  const COMBO = [1, 2, 3, 8, 16], LENGTH = 20000;
  let score, step, next, end, best = 0, on = false, sound = true, poseTimer;
  const files = {}, ring = (name, rate = 1) => {
    if (!sound) return;
    const a = (files[name] ??= new Audio(`sounds/${name}.wav`)).cloneNode();
    a.volume = .5; a.playbackRate = rate; a.play().catch(() => {});
  };
  const pose = (column, ms) => {
    buddy.style.setProperty('--pose', column); clearTimeout(poseTimer);
    poseTimer = setTimeout(() => buddy.style.setProperty('--pose', on && step > 3 ? 5 : 0), ms);
  };
  const show = () => { part('.score').textContent = score; part('.combo').textContent = COMBO[step] + 'x'; };
  function balls() {
    const w = field.clientWidth, h = field.clientHeight, size = Math.min(84, w * .24), spots = [];
    for (let tries = 0; spots.length < 3; tries++) {
      const x = Math.random() * (w - size), y = Math.random() * (h - size);
      if (tries > 200 || spots.every(p => Math.hypot(p[0] - x, p[1] - y) > size * 1.12)) spots.push([x, y]);
    }
    field.replaceChildren(...spots.map(([x, y], i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ball b' + (i + 1); b.textContent = i + 1;
      b.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
      b.addEventListener('pointerdown', e => { e.preventDefault(); tap(b, i + 1); });
      b.addEventListener('click', e => { if (!e.detail) tap(b, i + 1); }); // Keyboard
      return b;
    }));
    next = 1;
  }
  function pop(ball, words) {
    const x = ball.offsetLeft + ball.offsetWidth / 2, y = ball.offsetTop + ball.offsetHeight / 2;
    const add = (name, text, frames, ms) => {
      const d = document.createElement('span');
      d.className = name; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px';
      field.parentNode.querySelector('.fx').append(d);
      d.animate(frames, {duration: ms, easing: 'ease-out'}).onfinish = () => d.remove();
    };
    add('plus ' + ball.className.slice(-2), words, [{transform: 'translate(-50%,-50%)', opacity: 1}, {transform: 'translate(-50%,-190%)', opacity: 0}], 700);
    if (!calm) for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      add('bit ' + ball.className.slice(-2), '', [{transform: 'translate(-50%,-50%)'}, {transform: `translate(${Math.cos(a) * 70 - 6}px,${Math.sin(a) * 70 - 6}px) scale(0)`}], 450);
    }
  }
  function tap(ball, number) {
    if (!on || ball.disabled) return;
    if (number !== next) {
      step = 0; show(); ring('combo_drop'); pose(4, 700); pop(ball, 'Oops!');
      if (!calm) ball.animate([{translate: '-8px'}, {translate: '8px'}, {translate: 0}], 160);
      return;
    }
    score += 3 * COMBO[step]; pop(ball, '+' + 3 * COMBO[step]); ring('tap', 1 + number * .12 + step * .06); pose(step > 3 ? 6 : 2, 180);
    ball.disabled = true; ball.classList.add('gone');
    if (++next > 3) { step = Math.min(step + 1, 4); if (step === 4) pose(6, 300); balls(); }
    show();
  }
  function tick() {
    const left = end - performance.now();
    bar.style.transform = `scaleX(${Math.max(0, left / LENGTH)})`;
    if (left > 0) return requestAnimationFrame(tick);
    on = false; field.replaceChildren(); ring('level_up'); pose(3, 4000);
    const record = score > best; best = Math.max(best, score);
    result.textContent = `${score} points! ` + (record ? 'Your best so far.' : `Your best: ${best}.`);
    go.textContent = 'Play again'; cover.hidden = part('.cover a').hidden = false;
  }
  field.insertAdjacentHTML('afterend', '<div class="fx" aria-hidden="true"></div>');
  go.addEventListener('click', () => {
    score = step = 0; on = true; show(); cover.hidden = true; pose(3, 400); ring('round_clear');
    balls(); end = performance.now() + LENGTH; tick();
  });
  soundButton.addEventListener('click', () => {
    sound = !sound; soundButton.textContent = sound ? 'Sound on' : 'Sound off'; soundButton.setAttribute('aria-pressed', sound);
  });
}
}
