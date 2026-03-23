import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { JSDOM } from 'jsdom';

const appJs = readFileSync(resolve(__dirname, './app.js'), 'utf-8');
const html = `
  <!DOCTYPE html>
  <html>
  <body>
    <div class="app">
      <header class="app__header">
        <button id="shuffleBtn">Shuffle</button>
      </header>
      <main class="app__main">
        <section id="deck"></section>
        <div class="controls">
          <button id="nopeBtn">✖</button>
          <button id="superLikeBtn">★</button>
          <button id="likeBtn">♥</button>
        </div>
      </main>
    </div>
  </body>
  </html>
`;

describe('app.js', () => {
  let dom;
  let window;
  let document;

  beforeEach(() => {
    dom = new JSDOM(html, { runScripts: "dangerously", resources: "usable" });
    window = dom.window;
    document = window.document;

    // Mock setPointerCapture
    window.HTMLElement.prototype.setPointerCapture = () => {};
    window.HTMLElement.prototype.releasePointerCapture = () => {};

    // Inject app.js
    const script = document.createElement('script');
    script.textContent = appJs;
    document.body.appendChild(script);
  });

  it('should initialize the deck with 12 profiles on boot', () => {
    const deck = document.getElementById('deck');
    expect(deck.children.length).toBe(12);
  });

  it('should render profiles with correct structure', () => {
    const deck = document.getElementById('deck');
    const firstCard = deck.lastElementChild;

    expect(firstCard.tagName).toBe('ARTICLE');
    expect(firstCard.classList.contains('card')).toBe(true);
    expect(firstCard.querySelector('.card__gallery')).not.toBeNull();
    expect(firstCard.querySelector('.card__body')).not.toBeNull();
    expect(firstCard.querySelector('.card__title')).not.toBeNull();
    expect(firstCard.querySelector('.card__age')).not.toBeNull();
  });

  it('should shuffle the deck when shuffle button is clicked', () => {
    const deck = document.getElementById('deck');
    const shuffleBtn = document.getElementById('shuffleBtn');
    shuffleBtn.click();
    expect(deck.children.length).toBe(12);
  });

  it('should remove the top card when Like button is clicked', () => {
    const deck = document.getElementById('deck');
    const initialCount = deck.children.length;
    const topCard = deck.lastElementChild;
    
    const likeBtn = document.getElementById('likeBtn');
    likeBtn.click();
    
    expect(topCard.classList.contains('card--exit-right')).toBe(true);
    
    topCard.dispatchEvent(new window.Event('transitionend'));
    expect(deck.children.length).toBe(initialCount - 1);
  });

  it('should remove the top card when Nope button is clicked', () => {
    const deck = document.getElementById('deck');
    const initialCount = deck.children.length;
    const topCard = deck.lastElementChild;
    
    const nopeBtn = document.getElementById('nopeBtn');
    nopeBtn.click();
    
    expect(topCard.classList.contains('card--exit-left')).toBe(true);
    
    topCard.dispatchEvent(new window.Event('transitionend'));
    expect(deck.children.length).toBe(initialCount - 1);
  });

  it('should remove the top card when Super Like button is clicked', () => {
    const deck = document.getElementById('deck');
    const initialCount = deck.children.length;
    const topCard = deck.lastElementChild;
    
    const superLikeBtn = document.getElementById('superLikeBtn');
    superLikeBtn.click();
    
    expect(topCard.classList.contains('card--exit-up')).toBe(true);
    
    topCard.dispatchEvent(new window.Event('transitionend'));
    expect(deck.children.length).toBe(initialCount - 1);
  });

  it('should switch photos and update active state', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    const imgs = topCard.querySelectorAll('.card__gallery-img');
    const dots = topCard.querySelectorAll('.card__dot');
    
    if (imgs.length > 1) {
      window.showPhoto(topCard, 1);
      expect(imgs[0].classList.contains('active')).toBe(false);
      expect(imgs[1].classList.contains('active')).toBe(true);
      if (dots.length > 1) {
        expect(dots[0].classList.contains('active')).toBe(false);
        expect(dots[1].classList.contains('active')).toBe(true);
      }
      expect(topCard.dataset.photoIndex).toBe("1");
    }
  });

  it('should show "LIKE" stamp when dragging right', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    
    topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
    topCard.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 200, clientY: 100 })); // Dragged right by 100px
    
    expect(topCard.classList.contains('card--show-like')).toBe(true);
    expect(topCard.classList.contains('card--dragging')).toBe(true);
  });

  it('should show "NOPE" stamp when dragging left', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    
    topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 200, clientY: 100 }));
    topCard.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 100, clientY: 100 })); // Dragged left by 100px
    
    expect(topCard.classList.contains('card--show-nope')).toBe(true);
  });

  it('should show "SUPER" stamp when dragging up', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    
    topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 100, clientY: 200 }));
    topCard.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 100, clientY: 100 })); // Dragged up by 100px
    
    expect(topCard.classList.contains('card--show-super')).toBe(true);
  });

  it('should dismiss card to the right when swipe threshold is met', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    
    topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
    topCard.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 250, clientY: 100 })); // Dragged right by 150px (Threshold 100)
    topCard.dispatchEvent(new window.PointerEvent('pointerup', { clientX: 250, clientY: 100 }));
    
    expect(topCard.classList.contains('card--exit-right')).toBe(true);
  });

  it('should reset card position if swipe threshold is not met', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    
    topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
    topCard.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 150, clientY: 100 })); // Dragged right by 50px (Threshold 100)
    topCard.dispatchEvent(new window.PointerEvent('pointerup', { clientX: 150, clientY: 100 }));
    
    expect(topCard.classList.contains('card--exit-right')).toBe(false);
    expect(topCard.style.transform).toBe('');
  });

  it('should reset card position on pointercancel', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    
    topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
    topCard.dispatchEvent(new window.PointerEvent('pointermove', { clientX: 200, clientY: 100 }));
    topCard.dispatchEvent(new window.PointerEvent('pointercancel'));
    
    expect(topCard.classList.contains('card--dragging')).toBe(false);
    expect(topCard.style.transform).toBe('');
  });

  it('should switch photos on double tap', () => {
    const deck = document.getElementById('deck');
    const topCard = deck.lastElementChild;
    const imgs = topCard.querySelectorAll('.card__gallery-img');
    
    if (imgs.length > 1) {
      const rect = topCard.getBoundingClientRect();
      // Mock getBoundingClientRect
      topCard.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width: 400,
        height: 600
      });
      
      // First tap
      topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 300, clientY: 100 }));
      topCard.dispatchEvent(new window.PointerEvent('pointerup', { clientX: 300, clientY: 100 }));
      
      // Second tap (within 300ms)
      topCard.dispatchEvent(new window.PointerEvent('pointerdown', { clientX: 300, clientY: 100 }));
      topCard.dispatchEvent(new window.PointerEvent('pointerup', { clientX: 300, clientY: 100 }));
      
      expect(topCard.dataset.photoIndex).toBe("1");
      expect(imgs[1].classList.contains('active')).toBe(true);
    }
  });



});

