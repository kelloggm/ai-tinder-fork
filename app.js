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
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      img: imgFor(sample(UNSPLASH_SEEDS)),
      photos: [
        imgFor(sample(UNSPLASH_SEEDS)),
        imgFor(sample(UNSPLASH_SEEDS)),
        imgFor(sample(UNSPLASH_SEEDS))
      ]
    });
  }
  return profiles;
}

// -------------------
// UI rendering & Interaction
// -------------------
const deckEl = document.getElementById("deck");
const shuffleBtn = document.getElementById("shuffleBtn");
const likeBtn = document.getElementById("likeBtn");
const nopeBtn = document.getElementById("nopeBtn");
const superLikeBtn = document.getElementById("superLikeBtn");

let profiles = [];
let cardElements = [];

// Helper for swipe and drag logic
class SwipeCard {
  constructor(element, profile, handleResult) {
    this.el = element;
    this.profile = profile;
    this.handleResult = handleResult;

    this.photos = profile.photos || [profile.img];
    this.currentPhotoIndex = 0;

    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.lastTapTime = 0;
    this.isActive = false;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);

    this.el.addEventListener('pointerdown', this.onPointerDown);
    this.el.style.touchAction = 'none'; // Crucial for drag gestures on mobile
  }

  onPointerDown(e) {
    if (!this.isActive) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    this.isDragging = true;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.currentX = 0;
    this.currentY = 0;

    this.el.style.transition = 'none';
    this.el.setPointerCapture(e.pointerId);

    this.el.addEventListener('pointermove', this.onPointerMove);
    this.el.addEventListener('pointerup', this.onPointerUp);
    this.el.addEventListener('pointercancel', this.onPointerUp);

    // Double tap
    const now = Date.now();
    if (now - this.lastTapTime < 300) {
      this.handleDoubleTap();
    }
    this.lastTapTime = now;
  }

  onPointerMove(e) {
    if (!this.isDragging) return;
    this.currentX = e.clientX - this.startX;
    this.currentY = e.clientY - this.startY;
    const rot = this.currentX / 20;
    this.el.style.transform = `translate(${this.currentX}px, ${this.currentY}px) rotate(${rot}deg) scale(1.05)`;
  }

  onPointerUp(e) {
    if (!this.isDragging) return;
    this.isDragging = false;

    this.el.removeEventListener('pointermove', this.onPointerMove);
    this.el.removeEventListener('pointerup', this.onPointerUp);
    this.el.removeEventListener('pointercancel', this.onPointerUp);
    this.el.releasePointerCapture(e.pointerId);

    const SWIPE_THRESHOLD = 100;

    if (this.currentX > SWIPE_THRESHOLD) {
      this.flyOut(1, 0, 'like');
    } else if (this.currentX < -SWIPE_THRESHOLD) {
      this.flyOut(-1, 0, 'reject');
    } else if (this.currentY < -SWIPE_THRESHOLD) {
      this.flyOut(0, -1, 'superlike'); // Up
    } else {
      this.el.style.transition = 'transform 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)';
      this.el.style.transform = 'translate(0px, 0px) rotate(0deg) scale(1)';
    }
  }

  flyOut(dirX, dirY, result) {
    const x = dirX * (window.innerWidth + 200) || this.currentX;
    const y = dirY * (window.innerHeight + 200) || this.currentY;
    const rot = dirX * 20 + this.currentX / 20;
    this.el.style.transition = 'transform 0.4s ease-out';
    this.el.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
    setTimeout(() => {
      this.el.remove();
      if (this.handleResult) this.handleResult(result);
    }, 300);
  }

  handleDoubleTap() {
    if (this.photos.length > 1) {
      this.currentPhotoIndex = (this.currentPhotoIndex + 1) % this.photos.length;
      const imgEl = this.el.querySelector('.card__media');
      if (imgEl) imgEl.src = this.photos[this.currentPhotoIndex];
    }
  }
}

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";
  cardElements = [];

  [...profiles].reverse().forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";

    const img = document.createElement("img");
    img.className = "card__media";
    const photos = p.photos || [p.img];
    img.src = photos[0];
    img.alt = `${p.name} — profile photo`;
    img.draggable = false; // Prevent ghost drag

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

    const swipeCard = new SwipeCard(card, p, handleCardResult);
    cardElements.unshift(swipeCard);
  });

  updateActiveCard();
  deckEl.removeAttribute("aria-busy");
}

function updateActiveCard() {
  cardElements.forEach((sc, idx) => {
    sc.isActive = (idx === 0);
  });
}

function handleCardResult(result) {
  const sc = cardElements.shift();
  if (result === 'like') {
    handleLike(sc.profile);
  } else if (result === 'reject') {
    handleReject(sc.profile);
  } else if (result === 'superlike') {
    handleSuperLike(sc.profile);
  }
  updateActiveCard();
}

function handleLike(profile) {
  console.log(`Liked ${profile.name}! Triggering match check...`);
}

function handleReject(profile) {
  console.log(`Rejected ${profile.name}, removed from stack.`);
}

function handleSuperLike(profile) {
  console.log(`Super Liked ${profile.name}!`);
}

function resetDeck() {
  profiles = generateProfiles(12);
  renderDeck();
}

// Controls
function buttonAction(result) {
  if (cardElements.length > 0) {
    const sc = cardElements[0];
    if (result === 'like') sc.flyOut(1, 0, 'like');
    else if (result === 'reject') sc.flyOut(-1, 0, 'reject');
    else if (result === 'superlike') sc.flyOut(0, -1, 'superlike');
  }
}

likeBtn.addEventListener("click", () => buttonAction('like'));
nopeBtn.addEventListener("click", () => buttonAction('reject'));
superLikeBtn.addEventListener("click", () => buttonAction('superlike'));
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();
