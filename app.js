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
    const photoCount = 2 + Math.floor(Math.random() * 3); // 2-4 photos per profile
    const photos = [];
    for (let j = 0; j < photoCount; j++) {
      photos.push(imgFor(sample(UNSPLASH_SEEDS)));
    }
    
    profiles.push({
      id: `p_${i}_${Date.now().toString(36)}`,
      name: sample(FIRST_NAMES),
      age: 18 + Math.floor(Math.random() * 22),
      city: sample(CITIES),
      title: sample(JOBS),
      bio: sample(BIOS),
      tags: pickTags(),
      photos: photos,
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

function renderDeck() {
  deckEl.setAttribute("aria-busy", "true");
  deckEl.innerHTML = "";

  profiles.forEach((p, idx) => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.profileId = p.id;
    card.dataset.profileIndex = idx;

    const img = document.createElement("img");
    img.className = "card__media";
    img.src = p.photos[p.currentPhotoIndex];
    img.alt = `${p.name} — profile photo ${p.currentPhotoIndex + 1} of ${p.photos.length}`;
    img.dataset.profileId = p.id;
    img.dataset.photoIndex = p.currentPhotoIndex;
    
    // Add error handling for image loading
    img.onerror = function() {
      // Try to load a fallback image
      this.src = `https://picsum.photos/seed/${p.id}-${p.currentPhotoIndex}/400/600.jpg`;
      this.onerror = function() {
        // Final fallback - use a solid color with text
        this.style.display = 'none';
        const fallback = document.createElement('div');
        fallback.className = 'card__media-fallback';
        fallback.style.cssText = `
          height: 70%;
          width: 100%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 18px;
          text-align: center;
          padding: 20px;
        `;
        fallback.textContent = `${p.name}'s Photo ${p.currentPhotoIndex + 1}`;
        this.parentNode.insertBefore(fallback, this.nextSibling);
      };
    };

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

// -------------------
// Swipe and interaction logic
// -------------------
let currentCard = null;
let isDragging = false;
let startX = 0;
let startY = 0;
let currentX = 0;
let currentY = 0;
let cardStartTime = 0;

const SWIPE_THRESHOLD = 100;
const SUPER_LIKE_THRESHOLD = -100;
const ROTATION_FACTOR = 0.1;

function getTopCard() {
  const cards = deckEl.querySelectorAll('.card');
  return cards.length > 0 ? cards[0] : null;
}

function updateCardPositions() {
  const cards = deckEl.querySelectorAll('.card');
  cards.forEach((card, index) => {
    card.style.zIndex = cards.length - index;
    if (index === 0) {
      card.style.transform = 'translateY(0) scale(1) rotate(0deg)';
      card.style.opacity = '1';
    } else if (index === 1) {
      card.style.transform = 'translateY(10px) scale(0.985)';
      card.style.opacity = '0.95';
    } else if (index === 2) {
      card.style.transform = 'translateY(20px) scale(0.97)';
      card.style.opacity = '0.9';
    } else {
      card.style.transform = `translateY(${20 + (index - 2) * 5}px) scale(${0.97 - (index - 2) * 0.02})`;
      card.style.opacity = '0.85';
    }
  });
}

function removeCard(action) {
  const card = getTopCard();
  if (!card) return;

  const profileId = card.dataset.profileId;
  const profileIndex = parseInt(card.dataset.profileIndex);
  
  let endX = 0;
  let endY = 0;
  let rotation = 0;
  
  switch(action) {
    case 'like':
      endX = window.innerWidth + 200;
      rotation = 30;
      break;
    case 'nope':
      endX = -window.innerWidth - 200;
      rotation = -30;
      break;
    case 'superlike':
      endY = -window.innerHeight - 200;
      break;
  }
  
  card.style.transition = 'transform 0.5s ease-out, opacity 0.5s ease-out';
  card.style.transform = `translateX(${endX}px) translateY(${endY}px) rotate(${rotation}deg)`;
  card.style.opacity = '0';
  
  setTimeout(() => {
    card.remove();
    profiles.splice(profileIndex, 1);
    updateCardPositions();
    
    if (profiles.length === 0) {
      showNoMoreCards();
    }
  }, 500);
}

function showNoMoreCards() {
  deckEl.innerHTML = `
    <div style="text-align: center; padding: 40px; color: var(--muted);">
      <h2>No more cards!</h2>
      <p>Click Shuffle to generate new profiles</p>
    </div>
  `;
}

function handleSwipeStart(e) {
  currentCard = getTopCard();
  if (!currentCard) return;
  
  isDragging = true;
  cardStartTime = Date.now();
  
  const point = e.touches ? e.touches[0] : e;
  startX = point.clientX;
  startY = point.clientY;
  currentX = startX;
  currentY = startY;
  
  currentCard.style.transition = 'none';
  currentCard.style.cursor = 'grabbing';
}

function handleSwipeMove(e) {
  if (!isDragging || !currentCard) return;
  
  e.preventDefault();
  const point = e.touches ? e.touches[0] : e;
  currentX = point.clientX;
  currentY = point.clientY;
  
  const deltaX = currentX - startX;
  const deltaY = currentY - startY;
  const rotation = deltaX * ROTATION_FACTOR;
  
  currentCard.style.transform = `translateX(${deltaX}px) translateY(${deltaY}px) rotate(${rotation}deg)`;
  
  // Add visual feedback based on swipe direction
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  
  if (absX > absY) {
    if (deltaX > 50) {
      currentCard.style.borderColor = 'var(--like)';
      currentCard.style.borderWidth = '4px';
    } else if (deltaX < -50) {
      currentCard.style.borderColor = 'var(--nope)';
      currentCard.style.borderWidth = '4px';
    } else {
      currentCard.style.borderColor = 'rgba(255, 255, 255, 0.06)';
      currentCard.style.borderWidth = '1px';
    }
  } else {
    if (deltaY < -50) {
      currentCard.style.borderColor = 'var(--super)';
      currentCard.style.borderWidth = '4px';
    } else {
      currentCard.style.borderColor = 'rgba(255, 255, 255, 0.06)';
      currentCard.style.borderWidth = '1px';
    }
  }
}

function handleSwipeEnd(e) {
  if (!isDragging || !currentCard) return;
  
  isDragging = false;
  currentCard.style.cursor = 'grab';
  
  const deltaX = currentX - startX;
  const deltaY = currentY - startY;
  const deltaTime = Date.now() - cardStartTime;
  
  // Reset border
  currentCard.style.borderColor = 'rgba(255, 255, 255, 0.06)';
  currentCard.style.borderWidth = '1px';
  
  // Determine action based on swipe
  if (Math.abs(deltaX) > SWIPE_THRESHOLD || Math.abs(deltaY) > SWIPE_THRESHOLD) {
    if (deltaY < SUPER_LIKE_THRESHOLD && Math.abs(deltaY) > Math.abs(deltaX)) {
      removeCard('superlike');
    } else if (deltaX > 0) {
      removeCard('like');
    } else {
      removeCard('nope');
    }
  } else {
    // Snap back to center
    currentCard.style.transition = 'transform 0.3s ease-out';
    currentCard.style.transform = 'translateY(0) scale(1) rotate(0deg)';
  }
}

function handleDoubleClick(e) {
  const img = e.target.closest('.card__media');
  if (!img) return;
  
  const profileId = img.dataset.profileId;
  const profile = profiles.find(p => p.id === profileId);
  if (!profile) return;
  
  // Prevent rapid clicking
  if (img.dataset.loading === 'true') return;
  
  // Cycle to next photo
  profile.currentPhotoIndex = (profile.currentPhotoIndex + 1) % profile.photos.length;
  
  // Show loading state
  img.dataset.loading = 'true';
  img.style.opacity = '0.5';
  
  // Create new image to test loading
  const testImg = new Image();
  testImg.onload = () => {
    img.src = profile.photos[profile.currentPhotoIndex];
    img.alt = `${profile.name} — profile photo ${profile.currentPhotoIndex + 1} of ${profile.photos.length}`;
    img.dataset.photoIndex = profile.currentPhotoIndex;
    img.dataset.loading = 'false';
    img.style.opacity = '1';
  };
  
  testImg.onerror = () => {
    // Try fallback image
    const fallbackUrl = `https://picsum.photos/seed/${profile.id}-${profile.currentPhotoIndex}/400/600.jpg`;
    const fallbackImg = new Image();
    fallbackImg.onload = () => {
      img.src = fallbackUrl;
      img.alt = `${profile.name} — profile photo ${profile.currentPhotoIndex + 1} of ${profile.photos.length}`;
      img.dataset.photoIndex = profile.currentPhotoIndex;
      img.dataset.loading = 'false';
      img.style.opacity = '1';
    };
    fallbackImg.onerror = () => {
      // If all else fails, show a visual indicator
      img.style.opacity = '0';
      const existingFallback = img.parentNode.querySelector('.card__media-fallback');
      if (existingFallback) {
        existingFallback.remove();
      }
      const fallback = document.createElement('div');
      fallback.className = 'card__media-fallback';
      fallback.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        height: 70%;
        width: 100%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 18px;
        text-align: center;
        padding: 20px;
        z-index: 1;
      `;
      fallback.textContent = `${profile.name}'s Photo ${profile.currentPhotoIndex + 1}`;
      img.parentNode.insertBefore(fallback, img.nextSibling);
      img.dataset.loading = 'false';
    };
    fallbackImg.src = fallbackUrl;
  };
  
  testImg.src = profile.photos[profile.currentPhotoIndex];
}

// Event listeners for swipe gestures
deckEl.addEventListener('mousedown', handleSwipeStart);
deckEl.addEventListener('touchstart', handleSwipeStart, { passive: false });
document.addEventListener('mousemove', handleSwipeMove);
document.addEventListener('touchmove', handleSwipeMove, { passive: false });
document.addEventListener('mouseup', handleSwipeEnd);
document.addEventListener('touchend', handleSwipeEnd);

// Double tap for photo viewing
deckEl.addEventListener('dblclick', handleDoubleClick);

// Touch events for double tap detection
let lastTap = 0;
deckEl.addEventListener('touchend', (e) => {
  const currentTime = new Date().getTime();
  const tapLength = currentTime - lastTap;
  if (tapLength < 500 && tapLength > 0) {
    handleDoubleClick(e);
  }
  lastTap = currentTime;
});

// Control buttons
likeBtn.addEventListener("click", () => removeCard('like'));
nopeBtn.addEventListener("click", () => removeCard('nope'));
superLikeBtn.addEventListener("click", () => removeCard('superlike'));
shuffleBtn.addEventListener("click", resetDeck);

// Initialize card positions after render
const originalRenderDeck = renderDeck;
renderDeck = function() {
  originalRenderDeck();
  updateCardPositions();
};

// Boot
resetDeck();
