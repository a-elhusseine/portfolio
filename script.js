const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Les deux pages, index.html et en.html, partagent ce script : say(français, anglais).
const english = document.documentElement.lang.startsWith('en');
const say = (fr, en) => (english ? en : fr);

history.scrollRestoration = 'manual'; // chaque page s'ouvre en haut
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const small = matchMedia('(max-width: 47rem)');
const wide = matchMedia('screen and (min-width: 64.01rem)');
const views = $$('.view');
const home = $('#accueil');
const jobs = $$('.jobs details');
const skills = $$('.branch button');
const projects = $$('.project');
const groupOf = (item) => [jobs, skills, projects, steps].find((group) => group.includes(item));
const baseTitle = document.title;

/* ---------- Navigation : #identifiant affiche une page ou ouvre un poste ---------- */

function route() {
  const target = document.getElementById(location.hash.slice(1));
  const view = target?.closest('.view') ?? home;
  return { view, job: groupOf(target) ? target : null };
}

$$('.view h1').forEach((title) => { title.tabIndex = -1; });

/* ---------- Animations : tout arrive de la même façon, en montant légèrement ---------- */

const EASE = 'cubic-bezier(.2,.8,.3,1)';

function rise(items, delay = 0, gap = 50) {
  if (calm.matches) return;
  items.forEach((item, i) => item.animate(
    [{ opacity: 0, transform: 'translateY(.9rem)' }, { opacity: 1, transform: 'none' }],
    { duration: 420, delay: delay + i * gap, easing: EASE, fill: 'backwards' },
  ));
}

function enter(view) {
  rise($$(':scope > :not(.scene, .degrees, .climber)', view));
  if (view === home) rise($$('.scene span', view), 250, 200);
  if (view.id === 'formation') enterStairs();
  $$('.print', view).forEach((printed) => enterPrint(printed, 200));
}

/* ---------- Contact : les deux encres se posent l'une après l'autre ---------- */

function enterPrint(printed, delay) {
  if (calm.matches) return;
  const press = (plate, from, wait) => $(plate, printed).animate(
    [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }],
    { duration: 600, delay: delay + wait, easing: EASE, fill: 'backwards' },
  );
  press('.ink-portrait', 'translate(5%, 0)', 0);
  press('.ink-pattern', 'translate(-5%, 0)', 200);
  // Les lunettes descendent vite et se posent sur le nez.
  $('.thug', printed)?.animate(
    [{ transform: 'translateY(-75%)' }, { transform: 'none' }],
    { duration: 500, delay: delay + 300, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'backwards' },
  );
  // Puis la couronne tombe et rebondit une fois.
  $('.crown', printed)?.animate(
    [
      { transform: 'translateY(-70%) rotate(-14deg)', opacity: 0, easing: 'ease-in' },
      { transform: 'none', opacity: 1, offset: .6, easing: 'ease-out' },
      { transform: 'translateY(-9%) rotate(3deg)', offset: .8, easing: 'ease-in' },
      { transform: 'none' },
    ],
    { duration: 650, delay: delay + 800, fill: 'backwards' },
  );
}

/* ---------- La couronne : enchaînée au col, la chaîne ne se montre que si on tire dessus ---------- */

const COLLAR = [690, 860]; // en millièmes du portrait
const HOOK = [689, 136];
const LENGTH = 1380; // assez longue pour passer hors des cheveux
const LINKS = 19;

// Tracé des maillons, un sur deux vu de face, le long d'une courbe qui se tend quand la couronne s'éloigne.
function linksFrom([ax, ay]) {
  const [bx, by] = COLLAR;
  const [cx, cy] = [bx - ax, by - ay];
  const span = Math.hypot(cx, cy) || 1;
  const sag = (span * Math.sqrt(.375 * Math.max(0, LENGTH / span - 1))) / .75;
  const along = (.94 * cx + .34 * cy) / span;
  const [sx, sy] = [(.94 - (along * cx) / span) * sag, (.34 - (along * cy) / span) * sag];
  const points = Array.from({ length: 121 }, (_, i) => {
    const u = i / 120;
    const belly = 3 * u * (1 - u);
    return [ax + cx * u + sx * belly, ay + cy * u + sy * belly];
  });
  const reach = [0];
  for (let i = 1; i <= 120; i += 1) reach.push(reach[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const step = reach[120] / (LINKS - 1);
  const p = (v) => v.toFixed(1);
  let d = '';
  for (let n = 0, i = 0; n < LINKS; n += 1) {
    while (i < 119 && reach[i + 1] < n * step) i += 1;
    const [x, y] = points[i];
    const angle = Math.atan2(points[i + 1][1] - y, points[i + 1][0] - x);
    const half = step * (n % 2 ? .42 : .66);
    const [dx, dy] = [half * Math.cos(angle), half * Math.sin(angle)];
    const [from, to] = [`${p(x - dx)} ${p(y - dy)}`, `${p(x + dx)} ${p(y + dy)}`];
    const arc = `A${p(half)} 36 ${p((angle * 180) / Math.PI)} 1 0 `;
    d += n % 2 ? `M${from}L${to}` : `M${from}${arc}${to}${arc}${from}`;
  }
  return d;
}

function chainUp(portrait) {
  const crown = $('.crown', portrait);
  const chain = $('.chain', portrait);
  const hook = $('.hook', crown);
  const strokes = $$('path', chain);
  let pos = [0, 0]; // écart de la couronne, en pixels
  let speed = [0, 0];
  let grab = null;
  let last = 0;
  let frame = 0;
  let quiet = 0;

  const middle = () => {
    const box = crown.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const place = () => {
    crown.style.translate = `${pos[0]}px ${pos[1]}px`;
    crown.style.rotate = `${Math.max(-30, Math.min(30, -6 + (pos[0] / portrait.clientWidth) * 25))}deg`;
  };
  const draw = () => {
    const box = chain.getBoundingClientRect();
    const dot = hook.getBoundingClientRect();
    if (!box.width) return;
    const unit = box.width / 1000;
    const d = linksFrom([(dot.x + dot.width / 2 - box.x) / unit, (dot.y + dot.height / 2 - box.y) / unit]);
    strokes.forEach((path) => path.setAttribute('d', d));
  };
  const letGo = () => {
    cancelAnimationFrame(frame);
    portrait.classList.remove('held');
    crown.style.translate = '';
    crown.style.rotate = '';
    crown.style.animationDelay = '0s';
    pos = [0, 0];
    speed = [0, 0];
  };
  // Retour en ressort sur la tête.
  const spring = (dt) => {
    for (const k of [0, 1]) {
      speed[k] += (-170 * pos[k] - 15 * speed[k]) * dt;
      pos[k] += speed[k] * dt;
    }
    if (Math.hypot(...pos) < .5 && Math.hypot(...speed) < 8) letGo();
    else place();
  };
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (!grab) spring(Math.min(.03, (now - last) / 1000));
    last = now;
    draw();
  };

  crown.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    event.preventDefault();
    crown.setPointerCapture(event.pointerId);
    if (!portrait.classList.contains('held')) {
      // On part de l'endroit où la couronne flotte.
      const [x, y] = middle();
      portrait.classList.add('held');
      crown.style.translate = '0px';
      const [restX, restY] = middle();
      pos = [x - restX, y - restY];
      frame = requestAnimationFrame(tick);
    }
    grab = [event.clientX - pos[0], event.clientY - pos[1]];
    speed = [0, 0];
    clearTimeout(quiet);
    portrait.classList.add('pulled', 'protest');
    place();
  });
  crown.addEventListener('pointermove', (event) => {
    if (!grab) return;
    const unit = portrait.clientWidth / 1000;
    const pull = [event.clientX, event.clientY].map((v, k) => HOOK[k] - COLLAR[k] + (v - grab[k]) / unit);
    const far = Math.hypot(...pull);
    // Chaîne tendue : elle résiste, puis bloque.
    const held = far > LENGTH ? LENGTH + Math.min(LENGTH * .1, (far - LENGTH) * .25) : far;
    pos = pull.map((v, k) => ((v * held) / far - HOOK[k] + COLLAR[k]) * unit);
    place();
  });
  const release = () => {
    if (!grab) return;
    grab = null;
    portrait.classList.remove('pulled');
    quiet = setTimeout(() => portrait.classList.remove('protest'), 1800);
    if (calm.matches) letGo();
  };
  crown.addEventListener('pointerup', release);
  crown.addEventListener('pointercancel', release);
}
$$('.me').forEach(chainUp);

/* ---------- Le menu : on l'attrape, il devient un corps d'eau ; on le lâche, il s'aplatit sur le bord ---------- */

const rail = $('.rail');
const pill = $('.pill', rail);
const grip = $('.mover', rail);

function placePill(glide = true) {
  const link = $('[aria-current]', rail);
  const on = Boolean(link?.offsetWidth);
  // Une pastille qui apparaît se pose directement ; elle ne glisse que d'une touche à l'autre.
  pill.classList.toggle('glide', glide && on && pill.classList.contains('on'));
  pill.classList.toggle('on', on);
  if (!on) return;
  Object.assign(pill.style, { width: `${link.offsetWidth}px`, height: `${link.offsetHeight}px`, translate: `${link.offsetLeft}px ${link.offsetTop}px` });
}

// Met le menu à sa place : colonne à gauche ou à droite, barre en bas ; along va de 0 à 1 le long du bord.
function settle(edge, along) {
  rail.dataset.edge = edge;
  rail.style.setProperty('--along', along);
  document.documentElement.dataset.menu = edge;
  placePill(false);
  placeClimber();
  moveToken();
}

/* ---------- L'eau : un seul corps, en apesanteur, qui contient toutes les icônes ---------- */

const ROUND = 84; // rayon du corps d'eau
const SKIN = 120; // points de son contour
const STEP = 1 / 240; // pas de la simulation, en secondes
const water = { body: null };

// Contour d'un rectangle arrondi, en partant du milieu gauche et dans le sens des aiguilles d'une montre.
function slab({ x, y, width: w, height: h }, r = 16) {
  const arc = (Math.PI * r) / 2;
  const turn = (cx, cy, from) => [arc, (s) => [cx + r * Math.cos(from + s / r), cy + r * Math.sin(from + s / r)]];
  const parts = [
    [h / 2 - r, (s) => [x, y + h / 2 - s]], turn(x + r, y + r, Math.PI),
    [w - 2 * r, (s) => [x + r + s, y]], turn(x + w - r, y + r, -Math.PI / 2),
    [h - 2 * r, (s) => [x + w, y + r + s]], turn(x + w - r, y + h - r, 0),
    [w - 2 * r, (s) => [x + w - r - s, y + h]], turn(x + r, y + h - r, Math.PI / 2),
    [h / 2 - r, (s) => [x, y + h - r - s]],
  ];
  const total = parts.reduce((sum, [length]) => sum + length, 0);
  return Array.from({ length: SKIN }, (_, i) => {
    let s = (total * i) / SKIN;
    const part = parts.find(([length]) => { if (s <= length) return true; s -= length; return false; }) ?? parts.at(-1);
    return part[1](s);
  });
}

const middleOf = (el) => {
  const box = el.getBoundingClientRect();
  return [box.x + box.width / 2, box.y + box.height / 2];
};

// Arrête tout : plus d'eau, le menu est de nouveau visible à sa place.
function dry() {
  const { body } = water;
  water.body = null;
  if (body) {
    cancelAnimationFrame(body.frame);
    clearTimeout(body.timer);
    body.layer.remove();
  }
  $$('.splash').forEach((drop) => drop.remove());
  rail.classList.remove('lifted');
}

// Le contour du menu devient la surface de l'eau ; ses icônes se mettent à flotter dedans.
function gather(x, y) {
  const layer = document.createElement('div');
  layer.className = 'water';
  layer.innerHTML = `<div class="lens"></div><svg class="aqua"><defs><radialGradient id="aqua" cx=".5" cy=".5" r=".56" fx=".44" fy=".4"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset=".8" stop-color="#9c8265" stop-opacity=".14"/><stop offset=".93" stop-color="#4a3b32" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".7"/></radialGradient></defs>
    <path class="shade"/><path class="fill" fill="url(#aqua)"/><path class="card"/><path class="glint"/><path class="glint thin"/></svg>`;
  const links = $$('a', rail).filter((link) => link.offsetWidth);
  // L'icône de la page ouverte au centre, les autres en couronne autour.
  const first = Math.max(0, links.findIndex((link) => link.hasAttribute('aria-current')));
  const icons = links.map((link, i) => {
    const icon = $('svg', link);
    const [ix, iy] = middleOf(icon);
    const copy = icon.cloneNode(true);
    layer.append(copy);
    return { icon, copy, place: i === first ? 0 : ((i - first + links.length) % links.length), at: [ix, iy], speed: [0, 0] };
  });
  document.body.append(layer);
  water.body = {
    layer, icons, count: links.length - 1, phase: 'swim', time: 0, since: 0, card: 1, gloss: 0,
    at: [x, y], goal: [x, y], speed: [0, 0],
    skin: slab(rail.getBoundingClientRect()).map(([px, py]) => [px, py, 0, 0]),
    walls: [document.documentElement.clientWidth, innerHeight],
    frame: 0, timer: 0,
  };
  rail.classList.add('lifted');
  let last = performance.now();
  const run = (now) => {
    const { body } = water;
    if (!body) return;
    body.frame = requestAnimationFrame(run);
    for (let left = Math.min(.05, (now - last) / 1000); left > 0 && water.body; left -= STEP) flow(STEP);
    last = now;
    if (water.body) paint();
  };
  flow(STEP);
  paint();
  water.body.frame = requestAnimationFrame(run);
}

// Où la surface voudrait être : une sphère qui ondule, une flaque contre le bord, puis la forme du menu.
function surface(body) {
  const { at, time, phase, walls, edge } = body;
  if (phase === 'rest') return body.shape;
  if (phase === 'flat') {
    const across = edge === 'bottom' ? [body.long / 2, 48] : [48, body.long / 2];
    return body.skin.map((_, i) => {
      const a = Math.PI + (2 * Math.PI * i) / SKIN;
      return [body.hit[0] + across[0] * Math.cos(a), body.hit[1] + across[1] * Math.sin(a)];
    });
  }
  // Pressée contre un bord, l'eau s'étale le long de ce bord.
  const press = (gap) => Math.max(0, Math.min(1, 1 - gap / ROUND));
  const wideBy = 1 + .55 * Math.max(press(at[1]), press(walls[1] - at[1]));
  const highBy = 1 + .55 * Math.max(press(at[0]), press(walls[0] - at[0]));
  const calmly = calm.matches ? 0 : 1;
  return body.skin.map((_, i) => {
    const a = Math.PI + (2 * Math.PI * i) / SKIN;
    const r = ROUND * (1 + calmly * (.045 * Math.sin(2 * a + 1.5 * time) + .022 * Math.sin(3 * a - 2.1 * time + 1) + .01 * Math.sin(5 * a + 2.9 * time)));
    return [at[0] + r * wideBy * Math.cos(a), at[1] + r * highBy * Math.sin(a)];
  });
}

// Un pas de simulation : le centre suit la main, la surface et les icônes suivent avec leur propre inertie.
function flow(dt) {
  const { body } = water;
  const { at, speed, goal, skin, icons, walls } = body;
  body.time += dt;
  body.since += dt;
  const still = calm.matches;
  const [k, c] = body.phase === 'fly' ? [520, 30] : [700, 44];
  for (const n of [0, 1]) {
    if (still) { at[n] = goal[n]; speed[n] = 0; continue; }
    speed[n] += (k * (goal[n] - at[n]) - c * speed[n]) * dt;
    at[n] += speed[n] * dt;
  }
  const loose = body.phase === 'swim' || body.phase === 'fly';
  const pace = Math.hypot(...speed);
  const drift = loose ? speed : [0, 0];
  const [stiff, damp] = { swim: [240, 13], fly: [300, 15], flat: [420, 26], rest: [250, 17] }[body.phase];

  const goals = surface(body);
  const before = skin.map((p) => [p[2], p[3]]);
  skin.forEach((p, i) => {
    const q = goals[i];
    if (still) { [p[0], p[1]] = q; return; }
    // L'avant du corps tient, l'arrière traîne : l'eau s'étire dans son élan.
    const lead = loose && pace > 1 ? (((q[0] - at[0]) * speed[0] + (q[1] - at[1]) * speed[1]) / (ROUND * pace)) * Math.min(1, pace / 1100) : 0;
    const pull = stiff * (1 + .5 * lead);
    const near = [before[(i + SKIN - 1) % SKIN], before[(i + 1) % SKIN]];
    for (const n of [0, 1]) {
      p[n + 2] += (pull * (q[n] - p[n]) - damp * (p[n + 2] - drift[n]) + 34 * (near[0][n] + near[1][n] - 2 * before[i][n])) * dt;
      p[n] += p[n + 2] * dt;
      if (p[n] < 0) { p[n] = 0; p[n + 2] = Math.max(0, p[n + 2]); }
      if (p[n] > walls[n]) { p[n] = walls[n]; p[n + 2] = Math.min(0, p[n + 2]); }
    }
  });

  icons.forEach((item) => {
    const turn = still ? 0 : body.time;
    const a = (2 * Math.PI * item.place) / body.count - Math.PI / 2 + turn * .35;
    const far = item.place ? ROUND * .6 + 3 * Math.sin(turn * 1.7 + item.place) : 0;
    // Près d'un bord, les icônes se tassent sans sortir de l'eau.
    const heart = at.map((v, n) => Math.max(58, Math.min(walls[n] - 58, v)));
    const side = Math.max(0, Math.min(1, 1 - Math.min(at[0], walls[0] - at[0]) / ROUND));
    const floor = Math.max(0, Math.min(1, 1 - Math.min(at[1], walls[1] - at[1]) / ROUND));
    let q = [heart[0] + far * (1 + .5 * floor - .62 * side) * Math.cos(a), heart[1] + far * (1 + .5 * side - .62 * floor) * Math.sin(a)];
    if (body.phase === 'rest') q = item.home;
    if (body.phase === 'flat') q = item.home.map((v, n) => (n === (body.edge === 'bottom' ? 1 : 0) ? body.hit[n] + (body.hit[n] ? -20 : 20) : body.hit[n] + (v - body.hit[n]) * .6));
    const [ki, ci] = body.phase === 'rest' ? [230, 18] : body.phase === 'flat' ? [300, 22] : [150, 12];
    for (const n of [0, 1]) {
      if (still) { item.at[n] = q[n]; continue; }
      item.speed[n] += (ki * (q[n] - item.at[n]) - ci * (item.speed[n] - drift[n])) * dt;
      item.at[n] = Math.max(16, Math.min(walls[n] - 16, item.at[n] + item.speed[n] * dt));
    }
  });

  const toward = (value, end, rate) => value + (end - value) * Math.min(1, rate * dt);
  body.card = toward(body.card, body.phase === 'rest' ? 1 : 0, 9);
  body.gloss = toward(body.gloss, body.phase === 'swim' ? 1 : 0, body.phase === 'swim' ? 5 : 16);

  if (body.phase === 'fly' && (Math.hypot(goal[0] - at[0], goal[1] - at[1]) < 24 || body.since > .4)) {
    Object.assign(body, { phase: 'flat', since: 0 });
    scatter(body.hit, body.edge);
  } else if (body.phase === 'flat' && body.since > .17) {
    Object.assign(body, { phase: 'rest', since: 0 });
  } else if (body.phase === 'rest' && body.since > .45) {
    const off = Math.max(...skin.map((p, i) => Math.hypot(p[0] - goals[i][0], p[1] - goals[i][1])));
    if (off < 1 || body.since > 1.3) land();
  }
}

function paint() {
  const { layer, skin, icons, card, gloss, time } = water.body;
  const mid = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
  const d = `M${mid(skin.at(-1), skin[0])}${skin.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, skin[(i + 1) % SKIN])}`).join('')}Z`;
  const [shade, fill, plain, glint, spark] = $$('path', $('.aqua', layer));
  [shade, fill, plain].forEach((path) => path.setAttribute('d', d));
  shade.setAttribute('transform', `translate(0 ${4 + 6 * (1 - card)})`);
  shade.style.opacity = .16 + .84 * card;
  // La loupe : ce qui est derrière l'eau paraît flou.
  const lens = $('.lens', layer);
  lens.style.clipPath = `path('${d}')`;
  plain.style.opacity = card;
  // Les reflets longent la surface et se déforment avec elle.
  const heart = [0, 1].map((n) => skin.reduce((sum, p) => sum + p[n], 0) / SKIN);
  const along = (from, to, depth) => skin.slice(Math.round(from * SKIN), Math.round(to * SKIN)).map((p, i) => `${i ? 'L' : 'M'}${(heart[0] + (p[0] - heart[0]) * depth).toFixed(1)} ${(heart[1] + (p[1] - heart[1]) * depth).toFixed(1)}`).join('');
  const sway = .012 * Math.sin(time * 1.4);
  glint.setAttribute('d', along(.07 + sway, .19 + sway, .86));
  spark.setAttribute('d', along(.57 - sway, .7 - sway, .89));
  glint.style.opacity = gloss * .95;
  spark.style.opacity = gloss * .8;
  icons.forEach(({ copy, at: [x, y], place }) => {
    copy.style.transform = `translate(${x - 12}px, ${y - 12}px) rotate(${(calm.matches ? 0 : 14 * Math.sin(time * 1.2 + place * 1.9) * (1 - card)).toFixed(2)}deg)`;
  });
}

// Lâchée, l'eau file vers le bord, s'y aplatit, puis s'étale jusqu'à la forme du menu.
function splash(edge, along) {
  const { body } = water;
  settle(edge, along);
  if (!body || calm.matches) { dry(); return; }
  const to = rail.getBoundingClientRect();
  const walls = [document.documentElement.clientWidth, innerHeight];
  const flat = edge === 'bottom';
  const within = (value, low, high) => Math.max(low + 40, Math.min(high - 40, value));
  const hit = flat ? [within(body.at[0], to.left, to.right), walls[1]] : [edge === 'left' ? 0 : walls[0], within(body.at[1], to.top, to.bottom)];
  const inward = ROUND * .4;
  body.icons.forEach((item) => { item.home = middleOf(item.icon); });
  Object.assign(body, {
    phase: 'fly', since: 0, edge, hit, walls,
    long: (flat ? to.width : to.height) * .72,
    shape: slab(to),
    goal: flat ? [hit[0], hit[1] - inward] : [edge === 'left' ? inward : hit[0] - inward, hit[1]],
  });
}

// L'eau a repris la forme du menu : le vrai menu prend le relais.
function land() {
  dry();
  $$('.mover, .pill', rail).forEach((part) => part.animate([{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }], { duration: 260, easing: EASE }));
  if (rail.dataset.edge === 'bottom') $$('a span', rail).forEach((name) => name.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }));
}

// Gouttelettes : elles flottent un instant, puis le corps d'eau les reprend.
function scatter(hit, edge) {
  const out = { left: 0, right: Math.PI, bottom: -Math.PI / 2 }[edge];
  for (let i = 0; i < 8; i += 1) {
    const drop = document.createElement('span');
    drop.className = 'splash';
    const size = 6 + Math.random() * 12;
    const angle = out + (i / 7 - .5) * 2.6;
    const reach = 50 + Math.random() * 80;
    Object.assign(drop.style, { width: `${size}px`, height: `${size}px`, left: `${hit[0] - size / 2}px`, top: `${hit[1] - size / 2}px` });
    document.body.append(drop);
    const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    drop.animate(
      [{ transform: 'scale(.5)' }, { transform: `translate(${x}px, ${y}px) scale(1)`, offset: .45, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: `translate(${x * .55}px, ${y * .25}px) scale(.3)`, opacity: .9 }],
      { duration: 640, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'both' },
    ).finished.then(() => drop.remove(), () => {});
  }
}

function keepMenu(edge, along) {
  try { localStorage.setItem('menu', JSON.stringify({ edge, along })); } catch { /* stockage indisponible */ }
}

// Sans glisser : le menu se ramasse sur place, puis file vers le bord demandé.
function moveMenu(edge, along = .5) {
  dry();
  keepMenu(edge, along);
  if (calm.matches) { settle(edge, along); return; }
  const [x, y] = middleOf(rail);
  const [wide, high] = [document.documentElement.clientWidth, innerHeight];
  gather(x, y);
  water.body.goal = [Math.max(150, Math.min(wide - 150, x)), Math.min(high - 150, y)];
  water.body.timer = setTimeout(() => splash(edge, along), 420);
}

let hold = null; // le menu en main
let dropped = false;

// Taille du menu dans chaque format, mesurée sans rien montrer.
function measure() {
  const edge = rail.dataset.edge;
  const sizes = {};
  for (const side of ['left', 'bottom']) {
    rail.dataset.edge = side;
    sizes[side] = [rail.offsetWidth, rail.offsetHeight];
  }
  rail.dataset.edge = edge;
  return { ...sizes, right: sizes.left };
}

// Le bord où la bulle va tomber, et sa place le long de ce bord ; le milieu attire un peu.
function aim(x, y) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const [wide, high] = [document.documentElement.clientWidth, innerHeight];
  const away = Math.min(x, wide - x);
  // Le bas attire plus que les côtés ; l'écart évite d'hésiter entre les deux.
  const pull = hold.target?.[0] === 'bottom' ? .5 : .6;
  const edge = (high - y) * pull < away ? 'bottom' : x < wide / 2 ? 'left' : 'right';
  const [w, h] = hold.sizes[edge];
  const share = (start, room) => {
    const along = Math.max(0, Math.min(1, start / Math.max(1, room)));
    return Math.abs(along - .5) < .06 ? .5 : along;
  };
  return [edge, edge === 'bottom' ? share(x - w / 2 - rem, wide - 2 * rem - w) : share(y - h / 2 - 3.75 * rem, high - 7.5 * rem - h)];
}

rail.addEventListener('dragstart', (event) => event.preventDefault());
rail.addEventListener('pointerdown', (event) => {
  dropped = false;
  if (event.button || small.matches) return;
  dry();
  hold = { id: event.pointerId, start: [event.clientX, event.clientY], home: [rail.dataset.edge, Number(rail.style.getPropertyValue('--along') || .5)], spot: null, target: null };
});

// Écouté sur toute la page : un geste vif sort du menu avant qu'il ne suive.
addEventListener('pointermove', (event) => {
  if (hold?.id !== event.pointerId) return;
  if (!hold.spot) {
    if (Math.hypot(event.clientX - hold.start[0], event.clientY - hold.start[1]) < 6) return;
    rail.setPointerCapture(event.pointerId);
    hold.sizes = measure();
    gather(...hold.start);
    hold.spot = document.createElement('div');
    hold.spot.className = 'rail-spot';
    rail.before(hold.spot);
  }
  water.body.goal = [event.clientX, event.clientY];
  hold.target = aim(event.clientX, event.clientY);
  const [edge, along] = hold.target;
  const [w, h] = hold.sizes[edge];
  hold.spot.dataset.edge = edge;
  Object.assign(hold.spot.style, { width: `${w}px`, height: `${h}px` });
  hold.spot.style.setProperty('--along', along);
});

function drop(keep) {
  if (!hold) return;
  const { spot, target, home: back } = hold;
  hold = null;
  if (!spot) return;
  spot.remove();
  dropped = true; // le clic qui suit n'ouvre pas de page
  const place = keep ? target : back;
  keepMenu(...place);
  splash(...place);
}
addEventListener('pointerup', () => drop(true));
addEventListener('pointercancel', () => drop(false));
addEventListener('keydown', (event) => { if (event.key === 'Escape') drop(false); });
rail.addEventListener('click', (event) => {
  if (!dropped) return;
  dropped = false;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

// Un clic sur la poignée passe au bord suivant, les flèches le choisissent.
grip.addEventListener('click', () => moveMenu({ right: 'bottom', bottom: 'left', left: 'right' }[rail.dataset.edge]));
grip.addEventListener('keydown', (event) => {
  const edge = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'bottom' }[event.key];
  if (!edge) return;
  event.preventDefault();
  moveMenu(edge);
});

function show(view) {
  views.forEach((v) => { v.hidden = v !== view; });
  $('#prod').hidePopover?.();
  $$('.rail a').forEach((link) => {
    if (link.hash === `#${view.id}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  placePill();
  document.title = view === home ? baseTitle : `${view.dataset.title}, El Husseine Abderrahmani`;
  scrollTo(0, 0);
  if (view === home) resetAsk();
  rememberNeed(view);
  placeClimber();
}

function openJob(job) {
  if (projects.includes(job)) { job.scrollIntoView({ block: 'start' }); return; }
  if (steps.includes(job)) { if (!wide.matches) job.scrollIntoView({ block: 'start' }); return; }
  if (skills.includes(job)) {
    pickSkill(job);
    if (!wide.matches) job.scrollIntoView({ block: 'center' });
    return;
  }
  // Ouverture sans animation : la page a tout de suite sa hauteur finale.
  document.documentElement.classList.add('instant');
  groupOf(job).forEach((other) => { other.open = other === job; });
  if (!wide.matches) job.scrollIntoView({ block: 'start' });
  document.documentElement.classList.remove('instant');
  moveToken();
  $('summary', job).focus({ preventScroll: true });
}

/* ---------- Fil de navigation : le chemin suivi par le visiteur ---------- */

const trailBar = $('#trail');
const HOME = { hash: '#accueil', label: say('Accueil', 'Home') };
let trail = [HOME];
let fresh = false; // un clic dans le menu recommence le fil
let drawn = '';

$$('.rail a').forEach((link) => link.addEventListener('click', () => { fresh = link.hash !== location.hash; }));

const stepOf = (el) => ({
  hash: `#${el.id}`,
  label: el.dataset.title ?? ($('.company', el) ?? el).textContent,
});
const detailOf = (step) => [...jobs, ...skills, ...projects, ...steps].find((item) => `#${item.id}` === step?.hash);

function follow({ view, job }) {
  const before = drawn;
  if (view === home) trail = [HOME];
  else {
    if (fresh) trail = [HOME];
    const step = stepOf(job ?? view);
    const known = trail.findIndex((item) => item.hash === step.hash);
    if (known >= 0) {
      trail = trail.slice(0, known + 1); // retour à une étape déjà vue
    } else {
      const last = detailOf(trail.at(-1));
      if (job && last && groupOf(last) === groupOf(job)) trail.pop(); // une autre fiche de la même page
      else if (job && trail.length === 1) trail.push(stepOf(view)); // arrivée directe sur une fiche
      trail.push(step);
    }
  }
  fresh = false;
  drawn = JSON.stringify(trail);
  if (drawn !== before) drawTrail();
}

function drawTrail() {
  try { sessionStorage.setItem('trail', JSON.stringify(trail)); } catch { /* stockage indisponible */ }
  const room = innerWidth < 1200 ? 3 : 4;
  const shown = trail.length > room ? [trail[0], null, ...trail.slice(2 - room)] : trail;
  $('ol', trailBar).replaceChildren(...shown.map((step, i) => {
    const item = document.createElement('li');
    if (!step) {
      // Étapes masquées : le lien mène à la dernière d'entre elles.
      const hiddenStep = trail[trail.length - (room - 2) - 1];
      const link = document.createElement('a');
      link.href = hiddenStep.hash;
      link.textContent = '…';
      link.setAttribute('aria-label', `${say('Revenir à', 'Back to')} ${hiddenStep.label}`);
      item.append(link);
    } else if (i === shown.length - 1) {
      const here = document.createElement('span');
      here.setAttribute('aria-current', 'page');
      here.textContent = step.label;
      item.append(here);
    } else {
      const link = document.createElement('a');
      link.href = step.hash;
      link.textContent = step.label;
      item.append(link);
    }
    return item;
  }));
  trailBar.hidden = trail.length === 1;
  document.documentElement.classList.toggle('trail-on', trail.length > 1);
  if (!calm.matches && !trailBar.hidden) {
    $('li:last-child', trailBar).animate(
      [{ opacity: 0, transform: 'translateX(-1rem)' }, { opacity: 1, transform: 'none' }],
      { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
  }
}

// Une fiche ouverte dans la page entre aussi dans le fil, et dans l'adresse.
function followDetail(item) {
  history.replaceState(null, '', `#${item.id}`);
  follow({ view: item.closest('.view'), job: item });
}

try {
  const saved = JSON.parse(sessionStorage.getItem('trail') ?? 'null');
  // Même fil après un rechargement ou un changement de langue ; les noms sont relus dans la page.
  if (saved?.at(-1)?.hash === location.hash) {
    trail = saved.map(({ hash }) => document.getElementById(hash.slice(1))).filter(Boolean).map(stepOf);
    trail[0] = HOME;
  }
} catch { /* stockage indisponible */ }

let current = null;
let moving = false;

async function navigate() {
  if (moving) return; // la destination est relue à la fin de l'animation
  moving = true;
  let next = route();
  while (next.view !== current) {
    const first = current === null;
    if (!first && !calm.matches) await current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in' }).finished;
    next = route();
    follow(next);
    show(next.view);
    if (next.job) openJob(next.job);
    else keepOneOpen();
    enter(next.view);
    current = next.view;
    if (!first && !next.job) $('h1', current).focus({ preventScroll: true });
    next = route();
  }
  moving = false;
  follow(next);
  if (next.job && !next.job.open) openJob(next.job);
  if (!next.job) pickSkill(null);
  if (current === home) suggest();
}

addEventListener('hashchange', navigate);

/* ---------- Compétences : une stack à la fois ---------- */

const stacks = $$('[data-stack]');

function openStack(name) {
  stacks.forEach((button, i) => {
    const chosen = button.dataset.stack === name;
    button.setAttribute('aria-pressed', chosen);
    if (chosen) button.parentElement.style.setProperty('--n', i);
  });
  $$('[data-panel-stack]').forEach((panel) => { panel.hidden = panel.dataset.panelStack !== name; });
}

stacks.forEach((button) => button.addEventListener('click', () => {
  if (button.getAttribute('aria-pressed') === 'true') return;
  openStack(button.dataset.stack);
  // La compétence ouverte appartenait à l'autre stack : elle quitte le détail, l'adresse et le fil.
  if ($('.branch button[aria-pressed="true"]')) {
    pickSkill(null);
    const page = $('#competences');
    history.replaceState(null, '', '#competences');
    follow({ view: page, job: null });
  }
  enterStack();
}));

const detail = $('.skill-detail');

function pickSkill(skill) {
  skills.forEach((button) => button.setAttribute('aria-pressed', button === skill));
  if (!skill) {
    detail.textContent = say('Choisissez une compétence pour voir où elle a servi.', 'Pick a skill to see where I used it.');
    return;
  }
  openStack(skill.closest('.branch').dataset.panelStack);
  const name = document.createElement('b');
  name.append($('.ico', skill).cloneNode(true), skill.textContent);
  const places = skill.dataset.used.split(' ').filter(Boolean).map((id) => {
    const link = document.createElement('a');
    link.href = `#${id}`;
    link.textContent = stepOf($(`#${id}`)).label;
    return link;
  });
  detail.replaceChildren(name, ...(places.length ? places : [skill.dataset.note ?? say('Dans ma stack', 'In my stack')]));
}

skills.forEach((skill) => skill.addEventListener('click', () => {
  pickSkill(skill);
  followDetail(skill);
}));

function enterStack() {
  rise([$('.branch:not([hidden])')]);
}

/* ---------- Accueil : comprendre le besoin écrit ---------- */

// À nombre de mots reconnus égal, la première ligne l'emporte.
const ANSWERS = [
  ['artisansit', /artisan|vitrine|showcase|veille|laboratoire|nouveaute|laboratory|tech watch/g],
  ['serbi', /serbi|force de vente|sales force|flutter|tournee|itineraire|geospatia|sales rounds?|itinerary/g],
  ['tfa', /task force|\btfa\b|technicien|technician|field service|\bosrm\b|leaflet/g],
  ['lab', /\blab\b|kubernetes|\bk[38]s\b|linux|sonde|probe|supervision|monitoring|haute dispo|high availab|cluster|integration continue|continuous integration|\bci\b|devops|deploiement|deploy|\bgit\b|github|webhook|pipeline/g],
  ['automotive', /automobile|automotive|garage|concession|dealer|voiture|\bcars?\b|\bia\b|\bai\b|photo/g],
  ['nouba', /nouba|laravel|\bphp\b|file d.?attente|rendez-?vous|queue|appointment|waiting line/g],
  ['cookly', /coo+c?kly|next\.?js|\breact\b|nest\.?js|typescript|\bexpo\b/g],
  ['renfort', /renfor|equipe|sous-?trait|partenair|partenariat|integrateur|collabor|freelance|\besn\b|ressource|team|staff|partner|contractor|capacity|extra hands/g],
  ['incident', /bug|incident|support|panne|erreur|lent|corrig|correct|bloqu|urgen|maintenance|depann|fix|crash|slow|broken|issue|outage|error/g],
  ['cadrage', /cadr|\bkpi|dashboard|tableaux? de bord|indicateur|analys|process|atelier|\bbpm\b|former|formation|document|cahier|specif|estim|workflow|conseil|scop|require|workshop|training|specification|dashboard/g],
  ['methode', /method|agile|scrum|kanban|cycle en v|gestion de projet|project management|v-model|iterati/g],
  ['projets', /projet|realisation|portfolio|project/g],
  ['cv', /recrut|embauch|emploi|\bposte\b|\bcv\b|candidat|profil|\bhir(e|ing)\b|\bjobs?\b|resume|position/g],
  ['contact', /contact|courriel|email|joindre|linkedin|reach|get in touch/g],
  ['formation', /diplome|etudes|universite|master|licence|\bbts\b|degree|education|university|bachelor/g],
  ['parcours', /parcours|experience|entreprise|career|compan(y|ies)/g],
  ['s-azure', /azure|\bcloud\b|sharepoint|\bentra\b|infonuagique|microsoft/g],
  ['competences', /competence|docker|podman|conteneur|techno|langue|skill|stack|language/g],
  ['module', /modul|\bbi\b|decisionnel|patrimoine|asset|\bsfa\b|\bgis\b|geomati|geolog|cartograph|geoclaste|synchron|sqlite|controleur|force de vente|sales force|equipes? terrain|android|rapport|audit|backend|mobile|insidjam|develop|migr|version|\bapi\b|\bowl\b|python|personnalis|sur mesure|fonctionnalit|application|import|odoo|custom|feature|upgrade/g],
];

function understand(text) {
  const plain = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  let best = null;
  let score = 0;
  for (const [id, words] of ANSWERS) {
    const found = new Set(plain.match(words)).size;
    if (found > score) [best, score] = [id, found];
  }
  return best;
}

const input = $('#need');
const help = $('#ask-help');
const highlight = (id) => $$('.needs a').forEach((link) => link.classList.toggle('match', link.hash === `#${id}`));

input.addEventListener('input', () => {
  help.textContent = '';
  highlight(understand(input.value));
});

$('#ask').addEventListener('submit', (event) => {
  event.preventDefault();
  const answer = understand(input.value);
  if (answer) {
    location.hash = answer;
  } else if (!input.value.trim()) {
    help.textContent = say('Écrivez votre besoin ou choisissez une suggestion.', 'Type what you need or pick a suggestion.');
    input.focus();
  } else {
    const mail = document.createElement('a');
    mail.href = '#contact';
    mail.textContent = say('écrivez-moi', 'write to me');
    help.replaceChildren(say('Je n’ai pas de réponse toute prête. Choisissez une suggestion ou ', 'I have no ready answer for that. Pick a suggestion or '), mail, '.');
  }
});

function resetAsk() {
  input.value = '';
  help.textContent = '';
  highlight(null);
}

// Exemples écrits lettre par lettre, un seul passage, tant que le champ n'est pas utilisé.
const EXAMPLES = say(
  ['Du renfort pour mon équipe', 'Corriger un incident', 'Cadrer un projet', 'Un module Odoo sur mesure'],
  ['Extra hands for my team', 'Fix an incident', 'Scope a project', 'A custom Odoo module'],
);
let suggesting = false;

async function suggest() {
  if (suggesting || calm.matches) return;
  suggesting = true;
  const free = () => current === home && document.activeElement !== input && !input.value;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  await wait(1800);
  for (const example of EXAMPLES) {
    for (let i = 1; i <= example.length && free(); i++) {
      input.placeholder = example.slice(0, i);
      await wait(45);
    }
    if (!free()) break;
    await wait(1500);
  }
  input.placeholder = EXAMPLES.at(-1);
}

/* ---------- Formation : l'escalier ---------- */

const steps = ['#bts', '#licence', '#master'].map((id) => $(id));
const climber = $('.climber');

// Position du jeton posé sur une marche, dans le repère de la page.
function onStep(step) {
  const page = $('#formation').getBoundingClientRect();
  const box = step.getBoundingClientRect();
  return [box.left - page.left + 28, box.top - page.top - climber.offsetHeight];
}
const at = ([x, y]) => `translate(${x}px, ${y}px)`;

function placeClimber() {
  if ($('#formation').hidden || !climber.offsetHeight) return;
  climber.style.transform = at(onStep(steps.at(-1)));
}

function enterStairs() {
  placeClimber();
  if (calm.matches) return;
  steps.forEach((step, i) => step.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }],
    { duration: 450, delay: i * 140, easing: EASE, fill: 'backwards' }));
  climber.animate([{ opacity: 0, translate: '0 -2rem' }, { opacity: 1, translate: '0 0' }],
    { duration: 400, delay: 650, easing: EASE, fill: 'backwards' });
}

/* ---------- Projets : la présentation d'Artisans IT ---------- */

$('#creed-more').addEventListener('click', ({ currentTarget: button }) => {
  const full = $('#creed-full');
  full.hidden = !full.hidden;
  button.setAttribute('aria-expanded', !full.hidden);
  button.textContent = full.hidden ? say('Lire toute la présentation', 'Read the full introduction') : say('Réduire', 'Show less');
  if (full.hidden || calm.matches) return;
  $$('p', full).forEach((part, i) => part.animate(
    [{ opacity: 0, transform: 'translateY(1.25rem)' }, { opacity: 1, transform: 'none' }],
    { duration: 550, delay: i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
  ));
});

/* ---------- Task Force Automation : l'ordre de passage ---------- */

// Le premier point est le dépôt. L'application demande l'ordre à OSRM ; cette carte le calcule à vol d'oiseau.
const PLACES = [[112, 104], [30, 40], [206, 30], [60, 168], [196, 128], [92, 34], [150, 178], [24, 112], [214, 84]];
const MIXED = [1, 4, 7, 2, 3, 8, 5, 6];
const gap = (a, b) => Math.hypot(PLACES[a][0] - PLACES[b][0], PLACES[a][1] - PLACES[b][1]);
const lengthOf = (order) => [0, ...order].reduce((sum, stop, i) => sum + gap(stop, order[i] ?? 0), 0);

// 2-opt : retourner un morceau du trajet tant que cela le raccourcit.
function shorten(order) {
  let best = [...order];
  for (let better = true; better;) {
    better = false;
    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        const next = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)];
        if (lengthOf(next) < lengthOf(best) - .01) [best, better] = [next, true];
      }
    }
  }
  return best;
}

const way = $('#way');
let shortest = false;

function drawRoute(order) {
  way.setAttribute('d', `M${[0, ...order].map((stop) => PLACES[stop].join(' ')).join('L')}Z`);
  $('#stops').innerHTML = PLACES.map(([x, y], stop) => `<circle class="${stop ? '' : 'depot'}" cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y + 3.5}">${stop ? order.indexOf(stop) + 1 : ''}</text>`).join('');
}
drawRoute(MIXED);

$('#route-run').addEventListener('click', ({ currentTarget: button }) => {
  shortest = !shortest;
  const order = shortest ? shorten(MIXED) : MIXED;
  drawRoute(order);
  if (!calm.matches) {
    const total = way.getTotalLength();
    way.animate([{ strokeDasharray: total, strokeDashoffset: total }, { strokeDasharray: total, strokeDashoffset: 0 }], { duration: 1400, easing: 'cubic-bezier(.4,0,.2,1)' });
  }
  const saved = Math.round(100 * (1 - lengthOf(order) / lengthOf(MIXED)));
  $('#route-state').textContent = shortest ? say(`Trajet plus court de ${saved} %`, `Route ${saved}% shorter`) : say('Huit arrêts dans le désordre', 'Eight stops in no order');
  button.textContent = shortest ? say('Mélanger les arrêts', 'Shuffle the stops') : say('Optimiser l’ordre', 'Optimise the order');
});

/* ---------- Le Lab : du commit à la mise en service ---------- */

let sending = false;
let sent = 0;

$('#lab-run').addEventListener('click', async ({ currentTarget: button }) => {
  if (sending) return;
  sending = true;
  const lines = $$('.lab-steps li');
  const mark = (line, state, text) => { line.className = state; $('em', line).textContent = text; };
  const project = ['SERBI', 'Cookly'][sent++ % 2];
  $('#lab-project').textContent = project;
  lines.forEach((line) => mark(line, '', say('En attente', 'Waiting')));
  for (const [i, line] of lines.entries()) {
    mark(line, 'run', say('En cours', 'Running'));
    await new Promise((done) => setTimeout(done, calm.matches ? 0 : 750));
    mark(line, 'ok', [say('Reçu', 'Received'), say('Réussis', 'Passed'), say('Réussi', 'Done'), say('Disponible', 'Available')][i]);
  }
  $('#lab-state').textContent = say(`${project} : version testée, déployée et disponible`, `${project}: version tested, deployed and available`);
  button.textContent = say('Envoyer un autre commit', 'Send another commit');
  sending = false;
});

// Un pod tombe : la sonde le voit, les deux autres répondent, puis il est remplacé.
const pods = $$('.pods span');
let cut = 0;
let repairing = false;

$('#cluster-run').addEventListener('click', async () => {
  if (repairing) return;
  repairing = true;
  const pod = pods[cut++ % pods.length];
  const state = $('#cluster-state');
  pod.classList.add('down');
  state.textContent = say('Un pod est tombé, les deux autres répondent : service disponible', 'One pod is down, the other two respond: service available');
  await new Promise((done) => setTimeout(done, 2200));
  pod.classList.remove('down');
  if (!calm.matches) pod.animate([{ transform: 'scale(.6)' }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
  state.textContent = say('Pod remplacé, trois pods en marche', 'Pod replaced, three pods running');
  repairing = false;
});

/* ---------- Méthode : le contexte choisit le cadre ---------- */

const contexts = $$('[data-way]');
contexts.forEach((button) => button.addEventListener('click', () => {
  contexts.forEach((other) => other.setAttribute('aria-pressed', other === button));
  $$('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== button.dataset.way; });
  if (calm.matches) return;
  $$('[data-panel]:not([hidden]) li').forEach((step, i) => step.animate(
    [{ opacity: 0, transform: 'translateX(-1.5rem)' }, { opacity: 1, transform: 'none' }],
    { duration: 450, delay: i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
  ));
}));

/* ---------- Projets : l'analyse d'une pièce automobile ---------- */

const scan = $('#scan');
const scanState = $('#scan-state');
let scanning = false;

$('#scan-run').addEventListener('click', async ({ currentTarget: button }) => {
  if (scanning) return;
  scanning = true;
  scan.classList.remove('done');
  scanState.textContent = say('Analyse par l’IA…', 'AI analysis…');
  if (!calm.matches) {
    $('.disc', scan).animate([{ transform: 'rotate(0)' }, { transform: 'rotate(72deg)' }], { duration: 1800, easing: 'cubic-bezier(.4,0,.2,1)' });
    await $('.beam', scan).animate(
      [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(212px)', opacity: 1 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 1800, easing: 'ease-in-out' },
    ).finished;
  }
  scan.classList.add('done');
  scanState.textContent = say('Analyse terminée', 'Analysis complete');
  button.textContent = say('Analyser à nouveau', 'Analyse again');
  scanning = false;
});

/* ---------- Projets : le tableau d'appel de Nouba ---------- */

const flaps = $$('.flap');
let ticket = 43;

function callNext() {
  ticket = ticket >= 99 ? 1 : ticket + 1;
  const desk = String((ticket % 3) + 1);
  const text = `A${String(ticket).padStart(3, '0')}${desk}`;
  $('#call').textContent = `Ticket ${text.slice(0, 4)}, ${say('guichet', 'counter')} ${desk}`;
  flaps.forEach((flap, i) => {
    if (flap.textContent === text[i]) return;
    if (calm.matches) { flap.textContent = text[i]; return; }
    flap.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(90deg)' }], { duration: 130, delay: i * 50, easing: 'ease-in' })
      .finished.then(() => {
        flap.textContent = text[i];
        flap.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'rotateX(0)' }], { duration: 170, easing: 'ease-out' });
      });
  });
}
$('#next-ticket').addEventListener('click', callNext);

/* ---------- Contact : la phrase à compléter devient un lead dans le CRM ---------- */

const PROFILE = 'https://www.linkedin.com/in/el-husseine-abderrahmani/';
const letter = $('#letter');
const want = $('#want');
const note = $('#letter-note');
const chosen = (select) => select.selectedOptions[0].textContent;

// Le dernier besoin consulté est déjà choisi quand on arrive sur la page.
function rememberNeed(view) {
  const option = [...want.options].find((item) => item.value === view.id);
  if (!option) return;
  want.value = option.value;
  want.classList.add('known');
}

// Point d'entrée public du CRM d'Artisans IT (Odoo, module website_crm).
const LEADS = 'https://artisansit.com/website/form/crm.lead';
const send = $('button[type="submit"]', letter);

// Renvoie false si le CRM refuse la demande, et lève une erreur s'il est injoignable.
// Depuis un autre domaine, le navigateur cache la réponse : elle n'est lisible que si le site est servi par artisansit.com.
async function createLead(lead) {
  const form = new FormData();
  Object.entries(lead).forEach(([field, value]) => value && form.append(field, value));
  const answer = await fetch(LEADS, { method: 'POST', body: form, mode: 'no-cors', credentials: 'omit', signal: AbortSignal.timeout(15000) });
  if (answer.type === 'opaque') return true;
  return answer.ok && Boolean((await answer.json()).id);
}

letter.addEventListener('submit', async (event) => {
  event.preventDefault();
  const [who, org, more, mail] = ['#who', '#org', '#more', '#mail'].map((id) => $(id).value.trim());
  const need = `${chosen(want)[0].toUpperCase()}${chosen(want).slice(1)}`;
  const wish = `${say('J’aimerais', 'I would like to')} ${chosen(want)}, ${chosen($('#when'))}.`;
  const description = [wish, more, say('Envoyé depuis le portfolio, page en français.', 'Sent from the portfolio, English page.')].filter(Boolean).join('\n\n');
  send.disabled = true;
  note.textContent = say('Envoi en cours…', 'Sending…');
  let sent = false;
  try {
    sent = await createLead({ name: `Portfolio : ${need}${org ? `, ${org}` : ''}`, contact_name: who, partner_name: org, email_from: mail, description });
  } catch { /* CRM injoignable : on propose LinkedIn, la lettre reste remplie. */ }
  send.disabled = false;
  if (sent) {
    letter.reset();
    want.classList.remove('known');
    note.textContent = say('Merci, votre demande est partie.', 'Thank you, your request is on its way.');
    if (!calm.matches) enterPrint($('#print'), 0);
    return;
  }
  const link = document.createElement('a');
  link.href = PROFILE;
  link.textContent = say('écrivez-moi sur LinkedIn', 'write to me on LinkedIn');
  note.replaceChildren(say('L’envoi n’a pas abouti. Réessayez ou ', 'The request could not be sent. Try again or '), link, '.');
});

/* ---------- Langue : on garde la page en cours ---------- */

$('#lang').addEventListener('click', ({ currentTarget: link }) => { link.hash = location.hash; });

/* ---------- Projets : la réservation de Cookly ---------- */

const plates = $$('.plate');
let parts = plates.length;

$('#book').addEventListener('click', () => {
  parts = parts ? parts - 1 : plates.length;
  plates.forEach((plate, i) => plate.classList.toggle('taken', i >= parts));
  $('#parts').textContent = say(['Complet, à demain chez Sofia !', '1 part pour demain', '2 parts pour demain'], ['Sold out, see you at Sofia’s!', '1 portion for tomorrow', '2 portions for tomorrow'])[parts];
  $('#book').textContent = parts ? say('Réserver une part', 'Book a portion') : say('Recommencer', 'Start over');
});

/* ---------- Parcours : trajet, panneau et filtre ---------- */

const path = $('#parcours');
const token = $('.token', path);
const filters = $$('[data-filter]', path);
const found = $('.found', path);
let printing = false;
let openBefore = [];

// Sur grand écran, le panneau montre toujours une entreprise.
function keepOneOpen() {
  if (!wide.matches) return;
  if (!path.hidden && !jobs.some((job) => job.open)) jobs[0].open = true;
  moveToken();
}

// Le jeton rejoint l'étape ouverte, comme dans un processus en cours.
function moveToken() {
  const job = jobs.find((item) => item.open);
  if (!job || path.hidden) return;
  const row = $('summary', job);
  token.style.translate = `0 ${row.offsetTop + row.offsetHeight / 2 - token.offsetHeight / 2}px`;
}

function enterJob(job) {
  if (wide.matches) rise($$('.logos, .wordmark, .role, .when, .place, .missions, .tech, .product', job), 0, 35);
}

// Au bas du panneau : l'entreprise d'après et celle d'avant, dans l'ordre de la liste.
// Quand un filtre est actif, on ne parcourt que les entreprises concernées.
function drawSteps(job) {
  const list = jobs.filter((item) => item === job || !item.classList.contains('miss'));
  const at = list.indexOf(job);
  const step = (to, way, arrow) => {
    if (!to) return [];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = way;
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${arrow}"/></svg>`;
    button.append($('.company', to).textContent);
    button.addEventListener('click', () => {
      followDetail(to);
      to.open = true;
      $('summary', to).focus({ preventScroll: true });
    });
    return [button];
  };
  $('.steps', job).replaceChildren(...step(list[at - 1], 'newer', 'M12 20V4M5 11l7-7 7 7'), ...step(list[at + 1], 'older', 'M12 4v16M5 13l7 7 7-7'));
}

jobs.forEach((job) => {
  const steps = document.createElement('nav');
  steps.className = 'steps';
  steps.setAttribute('aria-label', say('Autres entreprises', 'Other companies'));
  $('.job-body', job).append(steps);
});
jobs.forEach(drawSteps);

jobs.forEach((job) => {
  $('summary', job).addEventListener('click', (event) => {
    if (wide.matches && job.open) event.preventDefault();
    if (!job.open) followDetail(job);
  });
  job.addEventListener('toggle', () => {
    if (!job.open || printing) return;
    groupOf(job).forEach((other) => { if (other !== job) other.open = false; });
    moveToken();
    enterJob(job);
  });
});
// Un domaine survolé allume sa tuile, et inversement.
const tiles = $$('[data-tile]');
tiles.forEach((tile) => {
  const light = (on) => tiles.forEach((other) => {
    if (other.dataset.tile === tile.dataset.tile) other.classList.toggle('on', on);
  });
  tile.addEventListener('pointerenter', () => light(true));
  tile.addEventListener('pointerleave', () => light(false));
});

wide.addEventListener('change', keepOneOpen);
addEventListener('resize', () => { moveToken(); placeClimber(); placePill(false); if (!trailBar.hidden) drawTrail(); });
document.fonts.ready.then(() => { moveToken(); placePill(false); });

// Le menu retrouve la place choisie, d'une page et d'une visite à l'autre.
try {
  const { edge, along } = JSON.parse(localStorage.getItem('menu')) ?? {};
  if (['left', 'right', 'bottom'].includes(edge) && along >= 0 && along <= 1) {
    rail.dataset.edge = edge;
    settle(edge, along);
  }
} catch { /* stockage indisponible ou illisible */ }

const tagged = (el, tag) => (el.dataset.tag ?? '').split(' ').includes(tag);

function filterJobs(tag) {
  filters.forEach((button) => button.setAttribute('aria-pressed', button.dataset.filter === tag));
  path.classList.toggle('filtering', Boolean(tag));
  const matches = jobs.filter((job) => {
    const items = $$('.missions li, .tech li', job);
    items.forEach((item) => item.classList.toggle('hit', Boolean(tag) && tagged(item, tag)));
    const match = !tag || items.some((item) => tagged(item, tag));
    job.classList.toggle('miss', !match);
    return match;
  });
  jobs.forEach(drawSteps);
  found.textContent = tag ? `${matches.length} ${matches.length > 1 ? say('entreprises', 'companies') : say('entreprise', 'company')} ${say('sur', 'of')} ${jobs.length}` : '';
  if (tag && wide.matches && !matches.some((job) => job.open)) { matches[0].open = true; followDetail(matches[0]); }
}

filters.forEach((button) => button.addEventListener('click', () => {
  filterJobs(button.getAttribute('aria-pressed') === 'true' ? null : button.dataset.filter);
}));

addEventListener('beforeprint', () => {
  printing = true;
  openBefore = jobs.map((job) => job.open);
  jobs.forEach((job) => { job.open = true; });
});
addEventListener('afterprint', () => {
  jobs.forEach((job, i) => { job.open = openBefore[i]; });
  setTimeout(() => { printing = false; }, 100);
});
$$('[data-print]').forEach((button) => button.addEventListener('click', () => print()));

navigate();
