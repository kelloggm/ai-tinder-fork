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
    // Multiple images per profile for double-tap photo cycling
    const images = Array.from({ length: 3 }, () => imgFor(sample(UNSPLASH_SEEDS)));
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      images,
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
    card.dataset.profileId = p.id;
    card.dataset.photoIndex = "0";

    const img = document.createElement("img");
    img.className = "card__media";
    img.src = p.images[0];
    img.alt = `${p.name} — profile photo ${1} of ${p.images.length}`;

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
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

function getTopCard() {
  return deckEl.querySelector(".card");
}

function removeCardFromDeck(card) {
  const profileId = card.dataset.profileId;
  card.remove();
  const idx = profiles.findIndex((p) => p.id === profileId);
  if (idx !== -1) profiles.splice(idx, 1);
}

function removeTopCard(action) {
  const top = getTopCard();
  if (!top) return;
  const direction = action === "like" ? "right" : action === "nope" ? "left" : "up";
  top.classList.add(`card--exit-${direction}`);
  top.addEventListener("transitionend", () => removeCardFromDeck(top), { once: true });
}

// Double-tap: cycle through profile photos on the top card (mouse dblclick + touch double-tap)
function cyclePhoto(card) {
  const img = card.querySelector(".card__media");
  if (!img) return;
  const profile = profiles.find((p) => p.id === card.dataset.profileId);
  if (!profile || !profile.images.length) return;
  const current = parseInt(card.dataset.photoIndex || "0", 10);
  const next = (current + 1) % profile.images.length;
  img.src = profile.images[next];
  img.alt = `${profile.name} — profile photo ${next + 1} of ${profile.images.length}`;
  card.dataset.photoIndex = String(next);
}

function setupDoubleTap(card) {
  if (card.dataset.doubletapSetup === "true") return;
  const img = card.querySelector(".card__media");
  if (!img) return;
  card.dataset.doubletapSetup = "true";
  img.addEventListener("dblclick", (e) => {
    e.preventDefault();
    cyclePhoto(card);
  });
  // Touch: double-tap within 300ms
  let lastTap = 0;
  img.addEventListener("touchend", (e) => {
    const now = Date.now();
    if (now - lastTap < 300) {
      e.preventDefault();
      cyclePhoto(card);
      lastTap = 0;
      return;
    }
    lastTap = now;
  }, { passive: false });
}

// Swipe: pointer events on deck, only move the top card
let pointerId = null;
let startX = 0;
let startY = 0;
let currentX = 0;
let currentY = 0;

function getTopCardEl() {
  return deckEl.querySelector(".card");
}

function onPointerDown(e) {
  if (pointerId !== null) return;
  const top = getTopCardEl();
  if (!top || !e.target.closest(".card") || e.target.closest(".card") !== top) return;
  pointerId = e.pointerId;
  startX = e.clientX;
  startY = e.clientY;
  currentX = 0;
  currentY = 0;
  top.style.transition = "none";
  e.preventDefault();
}

function onPointerMove(e) {
  if (e.pointerId !== pointerId) return;
  const top = getTopCardEl();
  if (!top) return;
  currentX = e.clientX - startX;
  currentY = e.clientY - startY;
  top.style.transform = `translate(${currentX}px, ${currentY}px) translateY(0) scale(1)`;
}

function onPointerUp(e) {
  if (e.pointerId !== pointerId) return;
  pointerId = null;
  const top = getTopCardEl();
  if (!top) return;
  top.style.transition = "";
  const threshold = 80;
  const dx = currentX;
  const dy = currentY;
  if (dx > threshold) {
    top.style.transform = "translate(120%, 0) translateY(0) scale(1)";
    top.addEventListener("transitionend", () => removeCardFromDeck(top), { once: true });
    return;
  }
  if (dx < -threshold) {
    top.style.transform = "translate(-120%, 0) translateY(0) scale(1)";
    top.addEventListener("transitionend", () => removeCardFromDeck(top), { once: true });
    return;
  }
  if (dy < -threshold) {
    top.style.transform = "translate(0, -120%) translateY(0) scale(1)";
    top.addEventListener("transitionend", () => removeCardFromDeck(top), { once: true });
    return;
  }
  top.style.transform = "";
}

function onPointerCancel(e) {
  if (e.pointerId === pointerId) {
    pointerId = null;
    const top = getTopCardEl();
    if (top) {
      top.style.transition = "";
      top.style.transform = "";
    }
  }
}

deckEl.addEventListener("pointerdown", onPointerDown, { passive: false });
deckEl.addEventListener("pointermove", onPointerMove, { passive: false });
deckEl.addEventListener("pointerup", onPointerUp, { passive: false });
deckEl.addEventListener("pointercancel", onPointerCancel, { passive: false });

// Re-apply double-tap when deck is re-rendered (we attach to each new top card after render)
const observer = new MutationObserver(() => {
  const top = getTopCard();
  if (top) setupDoubleTap(top);
});
observer.observe(deckEl, { childList: true, subtree: true });

// Controls: buttons perform same action as swipe
likeBtn.addEventListener("click", () => {
  if (getTopCard()) removeTopCard("like");
});
nopeBtn.addEventListener("click", () => {
  if (getTopCard()) removeTopCard("nope");
});
superLikeBtn.addEventListener("click", () => {
  if (getTopCard()) removeTopCard("superlike");
});
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();
// Attach double-tap to initial top card
setTimeout(() => {
  const top = getTopCard();
  if (top) setupDoubleTap(top);
}, 0);
