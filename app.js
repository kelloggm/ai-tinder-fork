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

function pickPhotos(count = 3) {
  const max = UNSPLASH_SEEDS.length;
  const n = Math.max(0, Math.min(count, max)); // clamp

  const seeds = new Set();
  while (seeds.size < n) seeds.add(sample(UNSPLASH_SEEDS));
  return Array.from(seeds).map(imgFor);
}

function generateProfiles(count = 12) {
  const profiles = [];
  for (let i = 0; i < count; i++) {
    const photos = pickPhotos(3);
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      photos,          // NEW: multiple photos
      photoIndex: 0,   // NEW: current photo index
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

// Gesture thresholds (tweak if you want)
const SWIPE_X_THRESHOLD = 110;   // px
const SWIPE_UP_THRESHOLD = 120;  // px (upwards)
const ROTATE_MAX_DEG = 18;       // degrees

function getTopProfile() {
  return profiles.length ? profiles[profiles.length - 1] : null; // top = last
}

function getTopCardEl() {
  return deckEl.lastElementChild; // because we render in order, last has highest z-index
}

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  profiles.forEach((p, idx) => {
    const card = document.createElement("article");
    card.className = "card";
    card.style.zIndex = String(idx); // last one visually on top

    // --- Image area ---
    const img = document.createElement("img");
    img.className = "card__media";
    img.src = p.photos[p.photoIndex] || p.photos[0];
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

  // IMPORTANT: attach gesture handlers ONLY to the top card
  attachHandlersToTopCard();
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// -------------------
// Double-tap logic (cycle photos)
// -------------------
function cycleTopPhoto() {
  const top = getTopProfile();
  const card = getTopCardEl();
  if (!top || !card) return;

  top.photoIndex = (top.photoIndex + 1) % top.photos.length;

  const imgEl = card.querySelector(".card__media");
  if (imgEl) imgEl.src = top.photos[top.photoIndex];
}

// -------------------
// Swipe actions (Reject / Like / Super Like)
// -------------------
let pendingRemovalTimeout = null;

function removeTopCardWithAnimation(action) {
  const top = getTopProfile();
  const card = getTopCardEl();
  if (!top || !card) return;

  // Cancel any pending removal to avoid stacked timeouts
  if (pendingRemovalTimeout) {
    clearTimeout(pendingRemovalTimeout);
    pendingRemovalTimeout = null;
  }

  // Capture the intended profile identity
  const expectedId = top.id ?? null;
  const expectedRef = top;

  const vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
  const vh = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);

  let toX = 0, toY = 0, rot = 0;

  if (action === "like") {
    toX = vw * 1.2; rot = 15;
  } else if (action === "reject") {
    toX = -vw * 1.2; rot = -15;
  } else if (action === "superlike") {
    toY = -vh * 1.2; rot = 0;
  }

  card.style.transition = "transform 220ms ease-out, opacity 220ms ease-out";
  card.style.transform = `translate(${toX}px, ${toY}px) rotate(${rot}deg)`;
  card.style.opacity = "0.2";

  pendingRemovalTimeout = window.setTimeout(() => {
    // Remove the SAME profile that was animated
    const idx = profiles.findIndex(p =>
      expectedId != null ? p.id === expectedId : p === expectedRef
    );

    if (idx !== -1) profiles.splice(idx, 1);

    pendingRemovalTimeout = null;
    renderDeck();
  }, 230);
}

function onLike() {
  removeTopCardWithAnimation("like");
}
function onReject() {
  removeTopCardWithAnimation("reject");
}
function onSuperLike() {
  removeTopCardWithAnimation("superlike");
}

// -------------------
// Swipe + drag gestures (Pointer Events)
// -------------------
function attachHandlersToTopCard() {
  const card = getTopCardEl();
  if (!card) return;

  // Make ONLY the top card interactive
  // (prevents tapping a lower card accidentally)
  Array.from(deckEl.children).forEach((el, i, arr) => {
    el.style.pointerEvents = (el === card) ? "auto" : "none";
  });

  // Reset inline style for the top card
  card.style.transition = "";
  card.style.opacity = "1";
  card.style.transform = "translate(0px, 0px) rotate(0deg)";

  let dragging = false;
  let pointerId = null;

  let startX = 0;
  let startY = 0;

  // Double-tap detection
  let lastTapTime = 0;
  let lastTapX = 0;
  let lastTapY = 0;

  function setTransform(dx, dy) {
    const rotate = Math.max(-ROTATE_MAX_DEG, Math.min(ROTATE_MAX_DEG, dx / 14));
    card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rotate}deg)`;
  }

  card.addEventListener("pointerdown", (e) => {
    // Stop browser from turning this into scroll/text select
    e.preventDefault();

    dragging = true;
    pointerId = e.pointerId;
    card.setPointerCapture(pointerId);

    card.style.transition = "";
    startX = e.clientX;
    startY = e.clientY;
  });

  card.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    e.preventDefault();

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    setTransform(dx, dy);
  });

  card.addEventListener("pointerup", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // Treat as tap if barely moved
    const TAP_MAX_MOVE = 10;
    if (absDx < TAP_MAX_MOVE && absDy < TAP_MAX_MOVE) {
      const now = Date.now();
      const DOUBLE_TAP_MS = 320;
      const DOUBLE_TAP_MAX_DIST = 25;

      const dist = Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY);

      if (now - lastTapTime < DOUBLE_TAP_MS && dist < DOUBLE_TAP_MAX_DIST) {
        // double tap => next photo
        cycleTopPhoto();
        lastTapTime = 0;
      } else {
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
      }

      // snap back
      card.style.transition = "transform 160ms ease-out";
      card.style.transform = "translate(0px, 0px) rotate(0deg)";
      return;
    }

    // Swipe detection
    const swipedRight = dx > SWIPE_X_THRESHOLD;
    const swipedLeft = dx < -SWIPE_X_THRESHOLD;
    const swipedUp = dy < -SWIPE_UP_THRESHOLD;

    // Prefer superlike if clearly upward and more vertical than horizontal
    if (swipedUp && absDy > absDx) {
      onSuperLike();
      return;
    }
    if (swipedRight) {
      onLike();
      return;
    }
    if (swipedLeft) {
      onReject();
      return;
    }

    // Not enough => snap back
    card.style.transition = "transform 160ms ease-out";
    card.style.transform = "translate(0px, 0px) rotate(0deg)";
  });

  card.addEventListener("pointercancel", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;

    card.style.transition = "transform 160ms ease-out";
    card.style.transform = "translate(0px, 0px) rotate(0deg)";
  });
}

  function onPointerCancel(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    card.style.transition = "transform 160ms ease-out";
    card.style.transform = "translate(0px, 0px) rotate(0deg)";
  }

 

// -------------------
// Controls (NOW implemented)
// -------------------
likeBtn.addEventListener("click", () => {
  onLike();
});
nopeBtn.addEventListener("click", () => {
  onReject();
});
superLikeBtn.addEventListener("click", () => {
  onSuperLike();
});
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();