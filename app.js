// app.js
// Plain global JS, no modules.

// -------------------
// Data generator
// -------------------
const TAGS = [
  "Coffee",
  "Hiking",
  "Movies",
  "Live Music",
  "Board Games",
  "Cats",
  "Dogs",
  "Traveler",
  "Foodie",
  "Tech",
  "Art",
  "Runner",
  "Climbing",
  "Books",
  "Yoga",
  "Photography",
];
const FIRST_NAMES = [
  "Alex",
  "Sam",
  "Jordan",
  "Taylor",
  "Casey",
  "Avery",
  "Riley",
  "Morgan",
  "Quinn",
  "Cameron",
  "Jamie",
  "Drew",
  "Parker",
  "Reese",
  "Emerson",
  "Rowan",
  "Shawn",
  "Harper",
  "Skyler",
  "Devon",
];
const CITIES = [
  "Brooklyn",
  "Manhattan",
  "Queens",
  "Jersey City",
  "Hoboken",
  "Astoria",
  "Williamsburg",
  "Bushwick",
  "Harlem",
  "Lower East Side",
];
const JOBS = [
  "Product Designer",
  "Software Engineer",
  "Data Analyst",
  "Barista",
  "Teacher",
  "Photographer",
  "Architect",
  "Chef",
  "Nurse",
  "Marketing Manager",
  "UX Researcher",
];
const BIOS = [
  "Weekend hikes and weekday lattes.",
  "Dog parent. Amateur chef. Karaoke enthusiast.",
  "Trying every taco in the city for science.",
  "Bookstore browser and movie quote machine.",
  "Gym sometimes, Netflix always.",
  "Looking for the best slice in town.",
  "Will beat you at Mario Kart.",
  "Currently planning the next trip.",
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

const ACTIONS = {
  REJECT: "reject",
  LIKE: "like",
  SUPER: "super",
};

const SWIPE_X_THRESHOLD = 110;
const SUPERLIKE_Y_THRESHOLD = 120;
const TAP_MOVE_THRESHOLD = 10;
const TAP_POSITION_THRESHOLD = 30;
const DOUBLE_TAP_MS = 320;

function sample(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickTags() {
  return Array.from(new Set(Array.from({ length: 4 }, () => sample(TAGS))));
}

function imgFor(seed) {
  return `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=1200&q=80`;
}

function makePhotos(count = 4) {
  return shuffle(UNSPLASH_SEEDS).slice(0, count).map((seed) => imgFor(seed));
}

function generateProfiles(count = 12) {
  const nextProfiles = [];

  for (let i = 0; i < count; i += 1) {
    const photos = makePhotos(4);
    nextProfiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      photos,
      photoIndex: 0,
    });
  }

  return nextProfiles;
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
let dragState = null;
let actionLocked = false;
let pendingActionTimer = null;
let lastTap = {
  time: 0,
  x: 0,
  y: 0,
  profileId: null,
};

function setControlsEnabled() {
  const disabled = profiles.length === 0 || actionLocked;
  [likeBtn, nopeBtn, superLikeBtn].forEach((btn) => {
    btn.disabled = disabled;
  });
  shuffleBtn.disabled = actionLocked;
}

function getSwipeAction(dx, dy) {
  if (dy < -SUPERLIKE_Y_THRESHOLD && Math.abs(dy) > Math.abs(dx) * 1.1) {
    return ACTIONS.SUPER;
  }
  if (dx > SWIPE_X_THRESHOLD) {
    return ACTIONS.LIKE;
  }
  if (dx < -SWIPE_X_THRESHOLD) {
    return ACTIONS.REJECT;
  }
  return null;
}

function snapCardBack(card) {
  card.style.transition = "transform 220ms ease";
  card.style.transform = "translate(0px, 0px) rotate(0deg)";
  card.style.opacity = "1";
}

function applyDragTransform(card, dx, dy) {
  const rotation = Math.max(-16, Math.min(16, dx / 18));
  card.style.transform = `translate(${dx}px, ${dy}px) rotate(${rotation}deg)`;
}

function cycleTopProfilePhoto() {
  const topProfile = profiles[0];
  if (!topProfile || topProfile.photos.length < 2) {
    return false;
  }

  topProfile.photoIndex = (topProfile.photoIndex + 1) % topProfile.photos.length;
  renderDeck();
  return true;
}

function handleTap(event) {
  const topProfile = profiles[0];
  if (!topProfile) {
    return false;
  }

  const now = Date.now();
  const isDoubleTap =
    now - lastTap.time <= DOUBLE_TAP_MS &&
    Math.abs(event.clientX - lastTap.x) <= TAP_POSITION_THRESHOLD &&
    Math.abs(event.clientY - lastTap.y) <= TAP_POSITION_THRESHOLD &&
    lastTap.profileId === topProfile.id;

  if (isDoubleTap) {
    lastTap.time = 0;
    return cycleTopProfilePhoto();
  }

  lastTap = {
    time: now,
    x: event.clientX,
    y: event.clientY,
    profileId: topProfile.id,
  };

  return false;
}

function animateTopCard(action) {
  if (actionLocked || profiles.length === 0) {
    return;
  }

  const topCard = deckEl.querySelector(".card.is-top");
  if (!topCard) {
    return;
  }

  actionLocked = true;
  setControlsEnabled();

  const distance = Math.max(window.innerWidth, window.innerHeight) * 1.2;
  let tx = 0;
  let ty = 0;
  let rot = 0;

  if (action === ACTIONS.LIKE) {
    tx = distance;
    rot = 18;
  } else if (action === ACTIONS.REJECT) {
    tx = -distance;
    rot = -18;
  } else {
    ty = -distance;
    rot = 0;
  }

  topCard.style.transition = "transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 280ms ease";
  topCard.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg)`;
  topCard.style.opacity = "0";

  if (pendingActionTimer !== null) {
    window.clearTimeout(pendingActionTimer);
  }

  pendingActionTimer = window.setTimeout(() => {
    profiles.shift();
    actionLocked = false;
    pendingActionTimer = null;
    renderDeck();
  }, 300);
}

function removeDragListeners(card) {
  card.removeEventListener("pointermove", onPointerMove);
  card.removeEventListener("pointerup", onPointerEnd);
  card.removeEventListener("pointercancel", onPointerEnd);
}

function onPointerMove(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  dragState.dx = event.clientX - dragState.startX;
  dragState.dy = event.clientY - dragState.startY;

  if (Math.abs(dragState.dx) > 2 || Math.abs(dragState.dy) > 2) {
    dragState.moved = true;
  }

  applyDragTransform(dragState.card, dragState.dx, dragState.dy);
}

function onPointerEnd(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  const { card, dx, dy } = dragState;

  card.classList.remove("is-dragging");
  removeDragListeners(card);
  if (card.hasPointerCapture(event.pointerId)) {
    card.releasePointerCapture(event.pointerId);
  }

  dragState = null;

  const isTap = Math.abs(dx) <= TAP_MOVE_THRESHOLD && Math.abs(dy) <= TAP_MOVE_THRESHOLD;
  if (isTap) {
    const didDoubleTap = handleTap(event);
    if (!didDoubleTap) {
      snapCardBack(card);
    }
    return;
  }

  const action = getSwipeAction(dx, dy);
  if (action) {
    animateTopCard(action);
    return;
  }

  snapCardBack(card);
}

function onPointerDown(event) {
  if (actionLocked || profiles.length === 0) {
    return;
  }

  if (dragState) {
    return;
  }

  if (event.button !== undefined && event.button !== 0) {
    return;
  }

  const card = event.currentTarget;

  dragState = {
    card,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    dx: 0,
    dy: 0,
    moved: false,
  };

  card.classList.add("is-dragging");
  card.style.transition = "none";
  card.setPointerCapture(event.pointerId);

  card.addEventListener("pointermove", onPointerMove);
  card.addEventListener("pointerup", onPointerEnd);
  card.addEventListener("pointercancel", onPointerEnd);
}

function bindTopCardInteractions() {
  const topCard = deckEl.querySelector(".card.is-top");
  if (!topCard) {
    return;
  }

  topCard.addEventListener("pointerdown", onPointerDown);
  topCard.addEventListener("dragstart", (event) => event.preventDefault());
}

function createPhotoDots(profile) {
  const dots = document.createElement("div");
  dots.className = "photo-dots";

  profile.photos.forEach((_, idx) => {
    const dot = document.createElement("span");
    dot.className = "photo-dot";
    if (idx === profile.photoIndex) {
      dot.classList.add("is-active");
    }
    dots.appendChild(dot);
  });

  return dots;
}

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  if (profiles.length === 0) {
    const empty = document.createElement("div");
    empty.className = "deck-empty";
    empty.textContent = "Out of profiles. Tap Shuffle for a new deck.";
    deckEl.appendChild(empty);

    deckEl.removeAttribute("aria-busy");
    setControlsEnabled();
    return;
  }

  for (let index = profiles.length - 1; index >= 0; index -= 1) {
    const profile = profiles[index];
    const depth = index;

    const card = document.createElement("article");
    card.className = "card";
    card.dataset.profileId = profile.id;
    card.style.zIndex = `${100 - depth}`;

    if (depth === 0) {
      card.classList.add("is-top");
    } else if (depth === 1) {
      card.classList.add("is-next");
    } else if (depth === 2) {
      card.classList.add("is-third");
    }

    const mediaWrap = document.createElement("div");
    mediaWrap.className = "card__media-wrap";

    const img = document.createElement("img");
    img.className = "card__media";
    img.src = profile.photos[profile.photoIndex];
    img.alt = `${profile.name} profile photo`;

    mediaWrap.appendChild(img);
    mediaWrap.appendChild(createPhotoDots(profile));

    const body = document.createElement("div");
    body.className = "card__body";

    const titleRow = document.createElement("div");
    titleRow.className = "title-row";
    titleRow.innerHTML = `
      <h2 class="card__title">${profile.name}</h2>
      <span class="card__age">${profile.age}</span>
    `;

    const meta = document.createElement("div");
    meta.className = "card__meta";
    meta.textContent = `${profile.title} • ${profile.city}`;

    const chips = document.createElement("div");
    chips.className = "card__chips";
    profile.tags.forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = tag;
      chips.appendChild(chip);
    });

    body.appendChild(titleRow);
    body.appendChild(meta);
    body.appendChild(chips);

    card.appendChild(mediaWrap);
    card.appendChild(body);

    deckEl.appendChild(card);
  }

  deckEl.removeAttribute("aria-busy");
  bindTopCardInteractions();
  setControlsEnabled();
}

function resetDeck() {
  if (pendingActionTimer !== null) {
    window.clearTimeout(pendingActionTimer);
    pendingActionTimer = null;
  }

  actionLocked = false;
  dragState = null;
  lastTap.time = 0;
  profiles = generateProfiles(12);
  renderDeck();
}

likeBtn.addEventListener("click", () => animateTopCard(ACTIONS.LIKE));
nopeBtn.addEventListener("click", () => animateTopCard(ACTIONS.REJECT));
superLikeBtn.addEventListener("click", () => animateTopCard(ACTIONS.SUPER));
shuffleBtn.addEventListener("click", resetDeck);

// Boot
resetDeck();
