// app.js
// Plain global JS, no modules. Adds gestures, actions, and a simple gallery.

// -------------------
// Data generator
// -------------------
const TAGS = [
  "Coffee","Hiking","Movies","Live Music","Board Games","Cats","Dogs","Traveler",
  "Foodie","Tech","Art","Runner","Climbing","Books","Yoga","Photography"
];
const FIRST_NAMES = [
  "Alex","Sam","Jordan","Taylor","Casey","Avery","Riley","Morgan","Quinn","Cameron",
  "Jamie","Drew","Parker","Reese","Emerson","Rowan","Shawn","Harper","Skyler","Devon"
];
const CITIES = [
  "Brooklyn","Manhattan","Queens","Jersey City","Hoboken","Astoria",
  "Williamsburg","Bushwick","Harlem","Lower East Side"
];
const JOBS = [
  "Product Designer","Software Engineer","Data Analyst","Barista","Teacher",
  "Photographer","Architect","Chef","Nurse","Marketing Manager","UX Researcher"
];
const BIOS = [
  "Weekend hikes and weekday lattes.",
  "Dog parent. Amateur chef. Karaoke enthusiast.",
  "Trying every taco in the city — for science.",
  "Bookstore browser and movie quote machine.",
  "Gym sometimes, Netflix always.",
  "Looking for the best slice in town.",
  "Will beat you at Mario Kart.",
  "Currently planning the next trip."
];

const UNSPLASH_SEEDS = [
  "1515462277126-2b47b9fa09e6",
  "1520975916090-3105956dac38",
  "1519340241574-2cec6aef0c01",
  "1554151228-14d9def656e4",
  "1548142813-c348350df52b",
  "1517841905240-472988babdf9",
  "1535713875002-d1d0cf377fde",
  "1545996124-0501ebae84d0",
  "1524504388940-b1c1722653e1",
  "1531123897727-8f129e1688ce",
];

function sample(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function pickTags() { return Array.from(new Set(Array.from({length:4}, ()=>sample(TAGS)))); }
function imgFor(seed) {
  return `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=1200&q=80`;
}

function generateProfiles(count = 12) {
  const profiles = [];
  for (let i = 0; i < count; i++) {
    // build a small photos array for gallery support (sample without replacement)
    const sampleUnique = (arr, n) => {
      const copy = arr.slice();
      for (let k = copy.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [copy[k], copy[j]] = [copy[j], copy[k]];
      }
      return copy.slice(0, n);
    };
    const seeds = sampleUnique(UNSPLASH_SEEDS, 3);
    const photos = seeds.map(s => imgFor(s));
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      photos,
      img: photos[0],
    });
  }
  return profiles;
}

// -------------------
// UI rendering + interactions
// -------------------
const deckEl = document.getElementById("deck");
const shuffleBtn = document.getElementById("shuffleBtn");
const likeBtn = document.getElementById("likeBtn");
const nopeBtn = document.getElementById("nopeBtn");
const superLikeBtn = document.getElementById("superLikeBtn");
const srLive = document.getElementById('sr-live');

let profiles = [];
let isAnimating = false;

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  profiles.forEach((p, idx) => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.index = idx;
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'article');
    card.setAttribute('aria-roledescription', 'profile card');
    card.setAttribute('aria-label', `${p.name}, ${p.age}, ${p.title} • ${p.city}`);

    const img = document.createElement("img");
    img.className = "card__media";
    img.src = p.img;
    img.alt = `${p.name} — profile photo`;

    const body = document.createElement("div");
    body.className = "card__body";

    const titleRow = document.createElement("div");
    titleRow.className = "title-row";
    titleRow.innerHTML = `
      <h2 class="card__title">${p.name}</h2>
      <span class="card__age">${p.age}</span>
    `;

    const meta = document.createElement("div");
    meta.className = "card__meta";
    meta.textContent = `${p.title} • ${p.city}`;

    const chips = document.createElement("div");
    chips.className = "card__chips";
    p.tags.forEach((t) => {
      const c = document.createElement("span");
      c.className = "chip";
      c.textContent = t;
      chips.appendChild(c);
    });

    body.appendChild(titleRow);
    body.appendChild(meta);
    body.appendChild(chips);

    card.appendChild(img);
    card.appendChild(body);

    deckEl.appendChild(card);

    // attach per-card interactions
    attachCardGestures(card, p);
  });

  deckEl.removeAttribute("aria-busy");

  // focus top card for keyboard users
  const top = deckEl.querySelector('.card');
  if (top) top.focus();
}

function popTopProfile(result) {
  const profile = profiles.shift();
  if (srLive && profile) srLive.textContent = `${result === 'like' ? 'Liked' : result === 'nope' ? 'Rejected' : 'Super liked'} ${profile.name}, ${profile.age}`;
  return profile;
}

function performAction(action) {
  if (isAnimating) return;
  const topCard = deckEl.querySelector('.card');
  if (!topCard) return;
  isAnimating = true;
  topCard.classList.add('animating');
  topCard.classList.add(`action-${action}`);

  // guard so cleanup runs only once
  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    topCard.removeEventListener('transitionend', onEnd);
    popTopProfile(action);
    renderDeck();
    isAnimating = false;
    // focus new top card or fallback to shuffle button
    const newTop = deckEl.querySelector('.card');
    if (newTop) newTop.focus(); else shuffleBtn && shuffleBtn.focus();
  };

  const onEnd = (e) => {
    if (done) return;
    // only run once for transform
    if (e.propertyName && e.propertyName.includes('transform')) cleanup();
  };

  topCard.addEventListener('transitionend', onEnd);
  // fallback in case transitionend doesn't fire
  setTimeout(() => { if (!done) cleanup(); }, 500);
}

function attachControls() {
  likeBtn.addEventListener('click', () => performAction('like'));
  nopeBtn.addEventListener('click', () => performAction('nope'));
  superLikeBtn.addEventListener('click', () => performAction('super'));
  shuffleBtn.addEventListener('click', resetDeck);
}

// Basic keyboard support
function attachKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (isAnimating) return;
    const focused = document.activeElement;
    // only handle keys when focus is on the deck, a card, or control buttons
    const allowed = deckEl.contains(focused) || focused === document.body || focused === likeBtn || focused === nopeBtn || focused === superLikeBtn;
    if (!allowed) return;

    if (e.key === 'ArrowRight') { e.preventDefault(); performAction('like'); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); performAction('nope'); }
    if (e.key === 'ArrowUp') { e.preventDefault(); performAction('super'); }

    if (e.key === ' ' || e.key === 'Enter') {
      // If a control button is focused, map Enter/Space to that button's action
      if (focused === likeBtn) { e.preventDefault(); performAction('like'); return; }
      if (focused === nopeBtn) { e.preventDefault(); performAction('nope'); return; }
      if (focused === superLikeBtn) { e.preventDefault(); performAction('super'); return; }
      // otherwise treat as global 'like' shortcut
      e.preventDefault(); performAction('like');
    }
  });
}

// Double-tap/dblclick gallery + pointer drag gestures
function attachCardGestures(cardEl, profile) {
  let startX = 0, startY = 0, currentX = 0, currentY = 0, dragging = false;
  let lastTap = 0;

  const media = cardEl.querySelector('.card__media');

  const onPointerDown = (ev) => {
    if (isAnimating) return;
    (ev.target).setPointerCapture && (ev.target).setPointerCapture(ev.pointerId);
    startX = ev.clientX; startY = ev.clientY; dragging = true;
    cardEl.classList.add('dragging');
  };

  const onPointerMove = (ev) => {
    if (!dragging) return;
    currentX = ev.clientX - startX; currentY = ev.clientY - startY;
    const rot = currentX / 12;
    cardEl.style.transform = `translate(${currentX}px, ${currentY}px) rotate(${rot}deg)`;
    // overlay classes could be toggled here for visual hints (not required)
  };

  const onPointerUp = (ev) => {
    if (!dragging) return;
    dragging = false;
    cardEl.classList.remove('dragging');
    cardEl.style.transform = '';

    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    const absX = Math.abs(dx); const absY = Math.abs(dy);
    const horizontalThreshold = 120;
    const verticalThreshold = 120;

    // double-tap/double-click detection (touch-friendly)
    const now = Date.now();
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      if (now - lastTap < 300) {
        openGallery(profile);
        lastTap = 0;
        return;
      }
      lastTap = now;
    }

    if (absX > horizontalThreshold && absX > absY) {
      if (dx > 0) performAction('like'); else performAction('nope');
      return;
    }

    if (dy < -verticalThreshold && absY > absX) {
      performAction('super');
      return;
    }

    // no action, snap back
    cardEl.style.transition = 'transform 180ms ease';
    requestAnimationFrame(() => cardEl.style.transform = '');
    cardEl.addEventListener('transitionend', function te() { cardEl.style.transition=''; cardEl.removeEventListener('transitionend', te); });
  };

  // use pointer events for mouse + touch
  cardEl.addEventListener('pointerdown', onPointerDown);
  cardEl.addEventListener('pointermove', onPointerMove);
  cardEl.addEventListener('pointerup', onPointerUp);
  cardEl.addEventListener('pointercancel', onPointerUp);

  // mouse dblclick fallback — guard against duplicate overlays
  media.addEventListener('dblclick', (e) => {
    if (document.querySelector('.gallery-overlay')) return;
    openGallery(profile);
  });
}

// Very small gallery overlay
function openGallery(profile) {
  // don't open multiple overlays
  if (document.querySelector('.gallery-overlay')) return;
  const overlay = document.createElement('div');
  overlay.className = 'gallery-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', `${profile.name} photos`);
  overlay.innerHTML = `
    <button class="gallery-close" aria-label="Close gallery">✕</button>
    <div class="gallery-slider">
      ${profile.photos.map((p, i) => `<img src="${p}" class="gallery-photo ${i===0? 'active':''}" />`).join('')}
    </div>
    <button class="gallery-prev" aria-label="Previous">‹</button>
    <button class="gallery-next" aria-label="Next">›</button>
  `;

  let idx = 0;
  const imgs = overlay.querySelectorAll('.gallery-photo');
  const show = (n) => {
    imgs.forEach((im, i) => {
      im.classList.toggle('active', i === n);
    });
  };

  const nextBtn = overlay.querySelector('.gallery-next');
  const prevBtn = overlay.querySelector('.gallery-prev');
  const closeBtn = overlay.querySelector('.gallery-close');

  // Use capture-mode listeners to ensure clicks are handled even if other listeners stop propagation
  nextBtn.addEventListener('click', () => { idx = (idx+1)%imgs.length; show(idx); }, { capture: true });
  prevBtn.addEventListener('click', () => { idx = (idx-1+imgs.length)%imgs.length; show(idx); }, { capture: true });
  closeBtn.addEventListener('click', () => closeGallery(overlay), { capture: true });

  // close when clicking on backdrop
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeGallery(overlay); }, { capture: true });

  document.body.appendChild(overlay);
  // focus the close button so it's immediately interactive (avoids first-click focusing issues)
  try { closeBtn.focus(); } catch (err) {}

  // trap focus inside the gallery (closeBtn, prevBtn, nextBtn)
  const focusables = [closeBtn, prevBtn, nextBtn];
  let focusIndex = 0;
  const onKey = (e) => {
    if (e.key === 'Escape') { closeGallery(overlay); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        focusIndex = (focusIndex - 1 + focusables.length) % focusables.length;
      } else {
        focusIndex = (focusIndex + 1) % focusables.length;
      }
      focusables[focusIndex].focus();
    }
    // left/right arrow navigate gallery
    if (e.key === 'ArrowRight') { idx = (idx+1)%imgs.length; show(idx); }
    if (e.key === 'ArrowLeft') { idx = (idx-1+imgs.length)%imgs.length; show(idx); }
  };
  document.addEventListener('keydown', onKey);
  overlay._cleanup = () => document.removeEventListener('keydown', onKey);
}

function closeGallery(overlay) { if (!overlay) return; overlay._cleanup && overlay._cleanup(); overlay.remove(); }

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// Boot
attachControls();
attachKeyboard();
resetDeck();
