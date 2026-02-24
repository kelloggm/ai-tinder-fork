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

/**
 * Returns a random element from an array.
 * @param {Array} arr - The array to sample from.
 * @returns {*} A random element from the array.
 */
function sample(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/**
 * Picks 4 random tags from the TAGS pool (with possible duplicates, deduplicated).
 * @returns {string[]} Array of up to 4 unique tag strings.
 */
function pickTags() { return Array.from(new Set(Array.from({length:4}, ()=>sample(TAGS)))); }

/**
 * Builds an Unsplash image URL for a given photo seed.
 * @param {string} seed - The Unsplash photo ID/seed.
 * @returns {string} The full Unsplash image URL.
 */
function imgFor(seed) {
  return `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=1200&q=80`;
}

/**
 * Generates an array of random profile objects for the deck.
 * @param {number} [count=12] - Number of profiles to generate.
 * @returns {Object[]} Array of profile objects with id, name, age, city, title, bio, tags, img.
 */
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

const SWIPE_THRESHOLD = 80;
const SWIPE_ANIMATION_MS = 280;

/**
 * Creates the Like, Nope, and Super Like overlay badge DOM elements for a card.
 * @returns {{ like: HTMLElement, nope: HTMLElement, super: HTMLElement }} Object with overlay elements.
 */
function createOverlayBadges() {
  const like = document.createElement("div");
  like.className = "card__overlay card__overlay--like";
  like.innerHTML = '<span class="card__badge card__badge--like">Like</span>';
  const nope = document.createElement("div");
  nope.className = "card__overlay card__overlay--nope";
  nope.innerHTML = '<span class="card__badge card__badge--nope">Nope</span>';
  const superLike = document.createElement("div");
  superLike.className = "card__overlay card__overlay--super";
  superLike.innerHTML = '<span class="card__badge card__badge--super">Super Like</span>';
  return { like, nope, super: superLike };
}

/**
 * Clears the deck and renders all current profiles as card elements.
 * Attaches swipe handlers after rendering.
 */
function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  profiles.forEach((p, idx) => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.profileIndex = String(idx);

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

    const badges = createOverlayBadges();
    card.appendChild(badges.like);
    card.appendChild(badges.nope);
    card.appendChild(badges.super);

    deckEl.appendChild(card);
  });

  deckEl.removeAttribute("aria-busy");
  attachSwipeHandlers();
}

/**
 * Returns the top (frontmost) card in the deck.
 * @returns {HTMLElement|null} The top card element, or null if deck is empty.
 */
function getTopCard() {
  return deckEl.querySelector(".card");
}

/**
 * Animates and removes the top card based on the given action (like, nope, super).
 * Updates the profiles array and reindexes remaining cards.
 * @param {"like"|"nope"|"super"} action - The swipe/like action to apply.
 */
function removeCard(action) {
  const topCard = getTopCard();
  if (!topCard) return;
  const profileIdx = parseInt(topCard.dataset.profileIndex, 10);
  const profile = profiles[profileIdx];

  topCard.classList.add("card--swiping");
  const rect = topCard.getBoundingClientRect();
  const deckRect = deckEl.getBoundingClientRect();
  let tx = 0, ty = 0, rot = 0;
  if (action === "like") {
    tx = deckRect.width + 100;
    rot = 15;
  } else if (action === "nope") {
    tx = -(deckRect.width + 100);
    rot = -15;
  } else if (action === "super") {
    ty = -(deckRect.height + 100);
    rot = 5;
  }
  topCard.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg)`;
  topCard.style.opacity = "0";

  setTimeout(() => {
    topCard.remove();
    profiles.splice(profileIdx, 1);
    reindexCards();
    console.log(`${action.toUpperCase()} — ${profile.name}`);
  }, SWIPE_ANIMATION_MS);
}

/**
 * Updates the data-profile-index attribute on each card to match its position in the deck.
 */
function reindexCards() {
  deckEl.querySelectorAll(".card").forEach((card, idx) => {
    card.dataset.profileIndex = String(idx);
  });
}

/**
 * Shows the overlay badge (Like, Nope, or Super Like) on a card.
 * @param {HTMLElement} card - The card element.
 * @param {"like"|"nope"|"super"} action - Which badge to show.
 */
function showBadge(card, action) {
  card.querySelectorAll(".card__overlay").forEach((o) => o.classList.remove("card__overlay--visible"));
  const overlay = card.querySelector(`.card__overlay--${action}`);
  if (overlay) overlay.classList.add("card__overlay--visible");
}

/**
 * Hides all overlay badges on a card.
 * @param {HTMLElement} card - The card element.
 */
function hideBadges(card) {
  card.querySelectorAll(".card__overlay").forEach((o) => o.classList.remove("card__overlay--visible"));
}

/**
 * Performs a swipe action on the top card (Like, Nope, or Super Like).
 * Shows the badge and removes the card with animation.
 * @param {"like"|"nope"|"super"} action - The swipe action.
 */
function swipeCard(action) {
  const topCard = getTopCard();
  if (!topCard) return;
  showBadge(topCard, action);
  removeCard(action);
}

let touchState = null;

/**
 * Extracts pointer coordinates from a mouse or touch event.
 * @param {MouseEvent|TouchEvent} e - The pointer/touch event.
 * @returns {{ x: number, y: number }} Client coordinates.
 */
function getPointerCoords(e) {
  if (e.touches && e.touches.length) {
    return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
  if (e.changedTouches && e.changedTouches.length) {
    return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  }
  return { x: e.clientX, y: e.clientY };
}

/**
 * Handles pointer/touch start; initiates swipe tracking for the top card.
 * @param {MouseEvent|TouchEvent} e - The pointer down or touchstart event.
 */
function onPointerStart(e) {
  if ("button" in e && e.button !== 0) return;
  const topCard = getTopCard();
  if (!topCard) return;
  e.preventDefault();
  const coords = getPointerCoords(e);
  touchState = {
    card: topCard,
    startX: coords.x,
    startY: coords.y,
    currentX: coords.x,
    currentY: coords.y,
  };
  topCard.classList.add("card--swiping");
}

/**
 * Handles pointer/touch move; updates card position and shows badge when threshold exceeded.
 * @param {MouseEvent|TouchEvent} e - The pointer move or touchmove event.
 */
function onPointerMove(e) {
  if (!touchState) return;
  e.preventDefault();
  const coords = getPointerCoords(e);
  touchState.currentX = coords.x;
  touchState.currentY = coords.y;
  const dx = touchState.currentX - touchState.startX;
  const dy = touchState.currentY - touchState.startY;
  const rot = Math.sign(dx) * Math.min(15, Math.abs(dx) / 10);
  touchState.card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;

  let badgeAction = null;
  if (dx > SWIPE_THRESHOLD && Math.abs(dy) < Math.abs(dx)) badgeAction = "like";
  else if (dx < -SWIPE_THRESHOLD && Math.abs(dy) < Math.abs(dx)) badgeAction = "nope";
  else if (dy < -SWIPE_THRESHOLD) badgeAction = "super";
  if (badgeAction) showBadge(touchState.card, badgeAction);
  else hideBadges(touchState.card);
}

/**
 * Handles pointer/touch end; commits swipe if threshold met, otherwise snaps card back.
 * @param {MouseEvent|TouchEvent} e - The pointer up or touchend event.
 */
function onPointerEnd(e) {
  if (!touchState) return;
  const dx = touchState.currentX - touchState.startX;
  const dy = touchState.currentY - touchState.startY;
  const deckRect = deckEl.getBoundingClientRect();
  let action = null;
  if (dx > SWIPE_THRESHOLD && Math.abs(dy) < Math.abs(dx)) action = "like";
  else if (dx < -SWIPE_THRESHOLD && Math.abs(dy) < Math.abs(dx)) action = "nope";
  else if (dy < -SWIPE_THRESHOLD) action = "super";

  if (action) {
    swipeCard(action);
  } else {
    touchState.card.classList.remove("card--swiping");
    touchState.card.style.transform = "";
    hideBadges(touchState.card);
  }
  touchState = null;
}

/**
 * Attaches mouse and touch event listeners to the deck for swipe gestures.
 */
function attachSwipeHandlers() {
  const opts = { passive: false };
  deckEl.addEventListener("mousedown", onPointerStart);
  deckEl.addEventListener("mousemove", onPointerMove);
  deckEl.addEventListener("mouseup", onPointerEnd);
  deckEl.addEventListener("mouseleave", onPointerEnd);
  deckEl.addEventListener("touchstart", onPointerStart, opts);
  deckEl.addEventListener("touchmove", onPointerMove, opts);
  deckEl.addEventListener("touchend", onPointerEnd, opts);
}

/**
 * Removes swipe handlers, regenerates profiles, and re-renders the deck.
 */
function resetDeck() {
  deckEl.removeEventListener("mousedown", onPointerStart);
  deckEl.removeEventListener("mousemove", onPointerMove);
  deckEl.removeEventListener("mouseup", onPointerEnd);
  deckEl.removeEventListener("mouseleave", onPointerEnd);
  deckEl.removeEventListener("touchstart", onPointerStart);
  deckEl.removeEventListener("touchmove", onPointerMove);
  deckEl.removeEventListener("touchend", onPointerEnd);
  profiles = generateProfiles(12);
  renderDeck();
}

likeBtn.addEventListener("click", () => swipeCard("like"));
nopeBtn.addEventListener("click", () => swipeCard("nope"));
superLikeBtn.addEventListener("click", () => swipeCard("super"));
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();
