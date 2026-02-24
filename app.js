// app.js
// Plain global JS, no modules.

// -------------------
// Data generator
// -------------------
const TAGS = [
  "Coffee", "Hiking", "Movies", "Live Music", "Board Games", "Cats", "Dogs", "Traveler",
  "Foodie", "Tech", "Art", "Runner", "Climbing", "Books", "Yoga", "Photography"
];
const FIRST_NAMES = [
  "Alex", "Sam", "Jordan", "Taylor", "Casey", "Avery", "Riley", "Morgan", "Quinn", "Cameron",
  "Jamie", "Drew", "Parker", "Reese", "Emerson", "Rowan", "Shawn", "Harper", "Skyler", "Devon"
];
const CITIES = [
  "Brooklyn", "Manhattan", "Queens", "Jersey City", "Hoboken", "Astoria",
  "Williamsburg", "Bushwick", "Harlem", "Lower East Side"
];
const JOBS = [
  "Product Designer", "Software Engineer", "Data Analyst", "Barista", "Teacher",
  "Photographer", "Architect", "Chef", "Nurse", "Marketing Manager", "UX Researcher"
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
function pickTags() { return Array.from(new Set(Array.from({ length: 4 }, () => sample(TAGS)))); }
function imgFor(seed) {
  return `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=1200&q=80`;
}

function generateProfiles(count = 12) {
  const profiles = [];
  for (let i = 0; i < count; i++) {
    const numImgs = 2 + Math.floor(Math.random() * 3); // 2 to 4 photos
    const imgs = Array.from({ length: numImgs }, () => imgFor(sample(UNSPLASH_SEEDS)));
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      imgs: imgs,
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
    card.style.zIndex = profiles.length - idx;
    card._imgs = p.imgs;
    card._currentImgIdx = 0;

    const img = document.createElement("img");
    img.className = "card__media";
    img.src = p.imgs[0];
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
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// Controls
let isDragging = false;
let startPos = { x: 0, y: 0 };
let currentPos = { x: 0, y: 0 };
let lastTap = 0;

function getTopCard() {
  const cards = Array.from(deckEl.querySelectorAll(".card")).filter(
    c => !c.className.includes("card--swipe")
  );
  return cards[0] || null;
}

function handleInteraction(direction) {
  const topCard = getTopCard();
  if (!topCard) return;
  let className = "";

  switch (direction) {
    case 'left': className = "card--swipe-left"; break;
    case 'right': className = "card--swipe-right"; break;
    case 'up': className = "card--swipe-up"; break;
  }

  topCard.classList.add(className);

  // Wait for animation then remove
  setTimeout(() => {
    topCard.remove();
    profiles.shift();
    if (profiles.length === 0) {
      deckEl.innerHTML = '<div class="note" style="text-align:center; padding-top:40px;">No more profiles! Click shuffle to reset.</div>';
    }
  }, 220);
}

function handleDoubleTap(card) {
  if (!card._imgs || card._imgs.length <= 1) return;

  console.log("Double tap: viewing next photo");

  card._currentImgIdx = (card._currentImgIdx + 1) % card._imgs.length;
  const imgElement = card.querySelector(".card__media");
  if (imgElement) {
    imgElement.src = card._imgs[card._currentImgIdx];
  }
}

function initGestures() {
  deckEl.addEventListener("mousedown", dragStart);
  deckEl.addEventListener("touchstart", dragStart);

  window.addEventListener("mousemove", dragMove);
  window.addEventListener("touchmove", dragMove);

  window.addEventListener("mouseup", dragEnd);
  window.addEventListener("touchend", dragEnd);
}

function dragStart(e) {
  const topCard = getTopCard();
  const card = e.target.closest(".card");
  if (!card || card !== topCard) return;

  // Double tap check
  const now = Date.now();
  if (now - lastTap < 300) {
    handleDoubleTap(card);
    return;
  }
  lastTap = now;

  if (e.type.includes("touch")) {
    e.preventDefault();
  }
  isDragging = true;
  startPos = getEventPos(e);
  currentPos = getEventPos(e); // Initialize to prevent massive dx/dy on single taps
  card.style.transition = "none";
}

function dragMove(e) {
  if (!isDragging) return;
  const card = getTopCard();
  if (!card) return;

  if (e.cancelable) e.preventDefault();
  currentPos = getEventPos(e);
  const dx = currentPos.x - startPos.x;
  const dy = currentPos.y - startPos.y;

  const rotation = dx / 20;
  card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rotation}deg)`;
}

function dragEnd() {
  if (!isDragging) return;
  isDragging = false;

  const card = getTopCard();
  if (!card) return;

  card.style.transition = "";
  const dx = currentPos.x - startPos.x;
  const dy = currentPos.y - startPos.y;

  const threshold = 100;

  if (dx > threshold) {
    handleInteraction('right');
  } else if (dx < -threshold) {
    handleInteraction('left');
  } else if (dy < -threshold) {
    handleInteraction('up');
  } else {
    // Reset position
    card.style.transform = "";
  }
}

function getEventPos(e) {
  return e.type.includes("touch")
    ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
    : { x: e.clientX, y: e.clientY };
}

likeBtn.addEventListener("click", () => handleInteraction('right'));
nopeBtn.addEventListener("click", () => handleInteraction('left'));
superLikeBtn.addEventListener("click", () => handleInteraction('up'));
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();
initGestures();
