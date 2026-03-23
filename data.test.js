import { describe, it, expect } from 'vitest';
import { generateProfiles, TAGS } from './data.js';

describe('data.js', () => {
  describe('generateProfiles', () => {
    it('should generate the specified number of profiles', () => {
      const count = 5;
      const profiles = generateProfiles(count);
      expect(profiles).toHaveLength(count);
    });

    it('should generate 12 profiles by default', () => {
      const profiles = generateProfiles();
      expect(profiles).toHaveLength(12);
    });

    it('should generate profiles with expected properties', () => {
      const profiles = generateProfiles(1);
      const profile = profiles[0];

      expect(profile).toHaveProperty('id');
      expect(profile).toHaveProperty('name');
      expect(profile).toHaveProperty('age');
      expect(profile).toHaveProperty('city');
      expect(profile).toHaveProperty('title');
      expect(profile).toHaveProperty('bio');
      expect(profile).toHaveProperty('tags');
      expect(profile).toHaveProperty('img');

      expect(typeof profile.id).toBe('string');
      expect(typeof profile.name).toBe('string');
      expect(typeof profile.age).toBe('number');
      expect(profile.age).toBeGreaterThanOrEqual(18);
      expect(profile.age).toBeLessThanOrEqual(40);
      expect(typeof profile.city).toBe('string');
      expect(typeof profile.title).toBe('string');
      expect(typeof profile.bio).toBe('string');
      expect(Array.isArray(profile.tags)).toBe(true);
      expect(profile.tags.length).toBeLessThanOrEqual(4);
      expect(typeof profile.img).toBe('string');
      expect(profile.img).toContain('https://images.unsplash.com/photo-');
    });

    it('should have unique tags in a profile', () => {
      const profiles = generateProfiles(10);
      profiles.forEach(p => {
        const uniqueTags = new Set(p.tags);
        expect(p.tags.length).toBe(uniqueTags.size);
      });
    });

    it('should only use tags from the TAGS list', () => {
      const profiles = generateProfiles(10);
      profiles.forEach(p => {
        p.tags.forEach(tag => {
          expect(TAGS).toContain(tag);
        });
      });
    });
  });
});
