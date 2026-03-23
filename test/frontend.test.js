import { describe, it, expect } from 'vitest';
import { generateProfiles } from '../data.js';

describe('generateProfiles', () => {
  it('returns 12 profiles by default', () => {
    const profiles = generateProfiles();
    expect(profiles.length).toBe(12);
  });

  it('accepts custom count', () => {
    const profiles = generateProfiles(3);
    expect(profiles.length).toBe(3);
  });

  it('profiles have required properties', () => {
    const profiles = generateProfiles(2);

    profiles.forEach(profile => {
      expect(profile.id).toBeDefined();
      expect(typeof profile.name).toBe('string');
      expect(profile.name.length).toBeGreaterThan(0);
      expect(typeof profile.age).toBe('number');
      expect(profile.age).toBeGreaterThanOrEqual(18);
      expect(profile.age).toBeLessThan(40);
      expect(typeof profile.city).toBe('string');
      expect(typeof profile.title).toBe('string');
      expect(typeof profile.bio).toBe('string');
      expect(Array.isArray(profile.tags)).toBe(true);
      expect(profile.tags.length).toBeGreaterThanOrEqual(3);
      expect(profile.tags.every(tag => typeof tag === 'string')).toBe(true);

      expect(typeof profile.img).toBe('string');
      expect(profile.img.startsWith('https://images.unsplash')).toBe(true);
    });
  });
});