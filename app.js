// app.js
// Plain global JS, no modules.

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
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      img: imgFor(sample(UNSPLASH_SEEDS)),
    });
  }
  return profiles;
}

// -------------------
// UI rendering
// -------------------
const deckEl = document.getElementById("deck");
const shuffleBtn = document.getElementById("shuffleBtn");
const likeBtn = document.getElementById("likeBtn");
const nopeBtn = document.getElementById("nopeBtn");
const superLikeBtn = document.getElementById("superLikeBtn");

let profiles = [];

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  profiles.forEach((p, idx) => {
    const card = document.createElement("article");
    card.className = "card";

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
  });

  // Attach handlers to the visual top card (last appended)
  const topCard = deckEl.lastElementChild;
  if (topCard) {
    const topImg = topCard.querySelector('.card__media');
    const topProfile = profiles[profiles.length - 1];
    attachCardGesture(topCard);
    if (topImg && topProfile) attachPhotoSwitchAndDoubleTap(topImg, topCard, topProfile);
  }

  deckEl.removeAttribute("aria-busy");
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// Small action state collectors
const liked = [];
const noped = [];
const superLiked = [];

function getTopCard() {
  // visual top card is the last child (appended last)
  return deckEl.lastElementChild;
}

function handleAction(action) {
  // remove the visual top profile (last in the array)
  const profile = profiles.pop();
  if (!profile) return;
  if (action === 'like') liked.push(profile);
  if (action === 'nope') noped.push(profile);
  if (action === 'super') superLiked.push(profile);
  console.log('Action:', action, 'profile:', profile.id);
  renderDeck();
}

function performSwipe(card, action) {
  if (!card) return;
  // prevent double-trigger
  if (card.dataset.animating === '1') return;
  card.dataset.animating = '1';

  const tx = action === 'like' ? 1000 : action === 'nope' ? -1000 : 0;
  const ty = action === 'super' ? -1000 : 0;
  const rot = (tx / 12) || (ty / 12);
  card.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1), opacity 300ms';
  card.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg)`;
  card.style.opacity = '0.98';

  setTimeout(() => {
    handleAction(action);
  }, 440);
}

// attach pointer drag gestures to a card (only top card)
function attachCardGesture(card) {
  let startX = null;
  let startY = null;
  let pointerId = null;
  let cancelled = false;

  function onDown(e) {
    // only primary
    if (e.button && e.button !== 0) return;
    startX = e.clientX;
    startY = e.clientY;
    pointerId = e.pointerId;
    card.setPointerCapture(pointerId);
    card.style.transition = 'none';
    cancelled = false;
  }

  function onMove(e) {
    if (startX === null) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const rot = dx / 12;
    card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;
  }

  function onUp(e) {
    if (startX === null) return;
    if (cancelled) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    startX = startY = null;
    try { card.releasePointerCapture(pointerId); } catch (err) {}

    const absX = Math.abs(dx);
    // thresholds: horizontal swipe >120px, upward swipe dy < -150px
    if (absX > 120) {
      performSwipe(card, dx > 0 ? 'like' : 'nope');
      return;
    }
    if (dy < -150) {
      performSwipe(card, 'super');
      return;
    }

    // reset
    card.style.transition = 'transform 220ms ease';
    card.style.transform = '';
    setTimeout(() => { card.style.transition = ''; }, 230);
  }

  function onCancel(e) {
    if (startX === null) return;
    cancelled = true;
    startX = startY = null;
    try { card.releasePointerCapture(pointerId); } catch (err) {}
    // reset visual state
    card.style.transition = 'transform 220ms ease';
    card.style.transform = '';
    setTimeout(() => { card.style.transition = ''; }, 230);
  }

  card.addEventListener('pointerdown', onDown);
  card.addEventListener('pointermove', onMove);
  card.addEventListener('pointerup', onUp);
  card.addEventListener('pointercancel', onCancel);
}

// photo switching (double-tap advances) — supports optional p.photos
function attachPhotoSwitchAndDoubleTap(img, card, profile) {
  const photos = profile.photos || [profile.img];
  card.dataset.photos = JSON.stringify(photos);
  card.dataset.photoIndex = 0;
  let lastTap = 0;

  img.addEventListener('click', (e) => {
    const now = Date.now();
    if (now - lastTap < 300) {
      // double-tap: advance
      const photos = JSON.parse(card.dataset.photos || '[]');
      if (!photos.length) return;
      let idx = Number(card.dataset.photoIndex || 0);
      idx = (idx + 1) % photos.length;
      card.dataset.photoIndex = idx;
      img.src = photos[idx];
      console.log('Photo switched:', profile.id, idx);
    }
    lastTap = now;
  });
}

// wire bottom controls to same logic
nopeBtn.addEventListener('click', () => performSwipe(getTopCard(), 'nope'));
likeBtn.addEventListener('click', () => performSwipe(getTopCard(), 'like'));
superLikeBtn.addEventListener('click', () => performSwipe(getTopCard(), 'super'));
shuffleBtn.addEventListener('click', resetDeck);

// Boot
resetDeck();
