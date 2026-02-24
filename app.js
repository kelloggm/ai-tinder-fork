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

    const photoCount = 4;
    const imgs = Array.from({ length: photoCount }, () => imgFor(sample(UNSPLASH_SEEDS)));
    
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      imgs,
      photoIndex: 0,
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
    img.src = p.imgs[p.photoIndex];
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

  deckEl.removeAttribute("aria-busy");
  attachTopCardHandlers();
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// Controls (intentionally not implemented)
likeBtn.addEventListener("click", () => commitSwipe("like"));
nopeBtn.addEventListener("click", () => commitSwipe("nope"));
superLikeBtn.addEventListener("click", () => commitSwipe("super"));

// Boot
resetDeck();
// -------------------
// Swipe + Double-tap behavior
// -------------------
const SWIPE_X_THRESHOLD = 90;
const SWIPE_UP_THRESHOLD = 90;
const ROTATE_MAX_DEG = 12;

let activePointerId = null;
let startX = 0;
let startY = 0;
let lastDx = 0;
let lastDy = 0;
let dragging = false;

let lastTapAt = 0;
let lastTapX = 0;
let lastTapY = 0;
let swipeInFlight = false;

function getTopCardEl() {
  // last appended is on top in your current renderDeck()
  return deckEl.lastElementChild;
}

function setCardTransform(card, dx, dy) {
  const rotate = Math.max(
    -ROTATE_MAX_DEG,
    Math.min(ROTATE_MAX_DEG, (dx / 300) * ROTATE_MAX_DEG)
  );
  card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rotate}deg)`;
}

function snapBack(card) {
  card.style.transition = "transform 180ms ease";
  card.style.transform = "";
  setTimeout(() => (card.style.transition = ""), 200);
}

function removeTopProfileAndRerender() {
  if (profiles.length > 0) profiles.pop();
  renderDeck();
  swipeInFlight = false; //unlock after we removed + rerendered 
}

function commitSwipe(direction) {
  if (swipeInFlight) return;
  const card = getTopCardEl();
  if (!card) return;

  swipeInFlight = true; 

  const offX =
    direction === "like" ? window.innerWidth :
    direction === "nope" ? -window.innerWidth : 0;

  const offY = direction === "super" ? -window.innerHeight : 0;

  card.style.transition = "transform 220ms ease";
  setCardTransform(card, offX, offY);

  setTimeout(removeTopProfileAndRerender, 230);
}

function cycleTopPhoto() {
  const p = profiles[profiles.length - 1];
  const card = getTopCardEl();
  if (!p || !card) return;

  p.photoIndex = (p.photoIndex + 1) % p.imgs.length;

  const img = card.querySelector("img.card__media");
  if (img) img.src = p.imgs[p.photoIndex];
}

function attachTopCardHandlers() {
  const card = getTopCardEl();
  if (!card) return;

  // Avoid re-attaching duplicates after re-render
  card.onpointerdown = null;
  card.onpointermove = null;
  card.onpointerup = null;
  card.onpointercancel = null;

  // Helps on touch devices so the browser doesn't steal the swipe
  card.style.touchAction = "none";

  card.onpointerdown = (e) => {
    activePointerId = e.pointerId;
    card.setPointerCapture?.(activePointerId);

    startX = e.clientX;
    startY = e.clientY;
    lastDx = 0;
    lastDy = 0;
    dragging = true;

    card.style.transition = "";
  };

  card.onpointermove = (e) => {
    if (!dragging || e.pointerId !== activePointerId) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    lastDx = dx;
    lastDy = dy;

    setCardTransform(card, dx, dy);
  };

  card.onpointerup = (e) => {
    if (e.pointerId !== activePointerId) return;

    dragging = false;
    activePointerId = null;

    const dx = lastDx;
    const dy = lastDy;

    // Double-tap (only if it was basically a tap, not a drag)
    const wasTap = Math.abs(dx) < 10 && Math.abs(dy) < 10;
    const now = Date.now();

    if (wasTap) {
      const nearLastTap =
        now - lastTapAt < 320 &&
        Math.abs(e.clientX - lastTapX) < 25 &&
        Math.abs(e.clientY - lastTapY) < 25;

      if (nearLastTap) {
        lastTapAt = 0;
        cycleTopPhoto();
        snapBack(card);
        return;
      }

      lastTapAt = now;
      lastTapX = e.clientX;
      lastTapY = e.clientY;

      snapBack(card);
      return;
    }

    // Swipe decisions
    if (dx > SWIPE_X_THRESHOLD) return commitSwipe("like");
    if (dx < -SWIPE_X_THRESHOLD) return commitSwipe("nope");
    if (dy < -SWIPE_UP_THRESHOLD) return commitSwipe("super");

    snapBack(card);
  };

  card.onpointercancel = () => {
    dragging = false;
    activePointerId = null;
    snapBack(card);
  };
}