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
    const photos = Array.from({ length: 3 }, () =>
      imgFor(sample(UNSPLASH_SEEDS))
    );
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      photos,
      currentPhotoIndex: 0,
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

// ---------------
// Visual feedback
// ---------------
function showFlash(type) {
  const overlay = document.createElement("div");
  overlay.className = `flash-overlay flash-overlay--${type}`;
  document.body.appendChild(overlay);

  const duration = type === "superlike" ? 2000 : 700;
  setTimeout(() => {
    overlay.remove();
  }, duration);
}

// ---------------
// Swipe helpers
// ---------------
function getTopCard() {
  return deckEl.querySelector(".card:last-child");
}

function removeTopProfile() {
  profiles.pop();
}

function completeSwipe(direction) {
  const card = getTopCard();
  if (!card) return;

  const rect = deckEl.getBoundingClientRect();
  let translateX = 0;
  let translateY = 0;
  let rotate = 0;

  if (direction === "right") {
    translateX = rect.width * 1.5;
    rotate = 24;
    showFlash("like");
  } else if (direction === "left") {
    translateX = -rect.width * 1.5;
    rotate = -24;
    showFlash("nope");
  } else if (direction === "up") {
    translateY = -rect.height * 1.5;
    rotate = 0;
    showFlash("superlike");
  }

  card.style.transition = "transform 260ms ease, opacity 260ms ease";
  card.style.transform = `translate(${translateX}px, ${translateY}px) rotate(${rotate}deg)`;
  card.style.opacity = "0";

  const handleTransitionEnd = () => {
    card.removeEventListener("transitionend", handleTransitionEnd);
    card.remove();
    removeTopProfile();
  };

  card.addEventListener("transitionend", handleTransitionEnd);
}

// ---------------
// Drag-to-swipe
// ---------------
let dragState = {
  active: false,
  startX: 0,
  startY: 0,
};

deckEl.addEventListener("pointerdown", (e) => {
  const card = getTopCard();
  if (!card || !e.target.closest(".card")) return;

  dragState.active = true;
  dragState.startX = e.clientX;
  dragState.startY = e.clientY;
  card.setPointerCapture(e.pointerId);
});

deckEl.addEventListener("pointermove", (e) => {
  if (!dragState.active) return;
  const card = getTopCard();
  if (!card) return;

  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  const rotate = dx * 0.08;

  card.style.transition = "none";
  card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rotate}deg)`;
});

deckEl.addEventListener("pointerup", (e) => {
  if (!dragState.active) return;
  dragState.active = false;
  const card = getTopCard();
  if (!card) return;

  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  const horizontalThreshold = 80;
  const verticalThreshold = 80;

  if (absDx > horizontalThreshold && absDx >= absDy) {
    completeSwipe(dx > 0 ? "right" : "left");
  } else if (-dy > verticalThreshold) {
    completeSwipe("up");
  } else {
    card.style.transition = "transform 200ms ease";
    card.style.transform = "translate(0px, 0px) rotate(0deg)";
  }
});

// ---------------
// Double-tap / double-click handler
// ---------------
function attachPhotoCycler(imgEl, profile) {
  imgEl.addEventListener("click", (e) => {
    // e.detail === 2 means this is the second click in a double-click/tap
    if (e.detail === 2) {
      e.preventDefault();
      cycleProfilePhoto(imgEl, profile);
    }
  });
}

function cycleProfilePhoto(imgEl, profile) {
  if (!profile.photos || profile.photos.length === 0) return;
  profile.currentPhotoIndex =
    (profile.currentPhotoIndex + 1) % profile.photos.length;
  imgEl.src = profile.photos[profile.currentPhotoIndex];
}

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  profiles.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";

    const img = document.createElement("img");
    img.className = "card__media";
    img.src = p.photos[p.currentPhotoIndex ?? 0];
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

    attachPhotoCycler(img, p);

    deckEl.appendChild(card);
  });

  deckEl.removeAttribute("aria-busy");
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// Controls
likeBtn.addEventListener("click", () => {
  completeSwipe("right");
});
nopeBtn.addEventListener("click", () => {
  completeSwipe("left");
});
superLikeBtn.addEventListener("click", () => {
  completeSwipe("up");
});
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();
