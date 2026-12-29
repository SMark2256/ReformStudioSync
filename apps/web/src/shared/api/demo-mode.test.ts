import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isDemoMode, isTestEnvironment } from './demo-mode';

// TICKET-49: a recepció tesztkártyái csak tesztkörnyezetben látszanak.
describe('isTestEnvironment', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DEMO_MODE', 'false');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('a demó preview hoston igaz', () => {
    expect(
      isTestEnvironment('demo-reformstudiosync.devdemos.workers.dev'),
    ).toBe(true);
  });

  it('helyi fejlesztésnél igaz', () => {
    expect(isTestEnvironment('localhost')).toBe(true);
    expect(isTestEnvironment('127.0.0.1')).toBe(true);
  });

  it('élesben hamis', () => {
    expect(isTestEnvironment('reformstudiosync.devdemos.workers.dev')).toBe(
      false,
    );
    expect(isTestEnvironment('www.demo-studio.hu')).toBe(false);
  });

  it('Demó módban a hosttól függetlenül igaz', () => {
    vi.stubEnv('VITE_DEMO_MODE', 'true');
    expect(isTestEnvironment('reformstudiosync.devdemos.workers.dev')).toBe(
      true,
    );
  });

  it('a bétában sehol nincs tesztkártya, és a /demo cím sem kapcsol demó módba (TICKET-76)', () => {
    vi.stubEnv('VITE_BETA', 'true');
    window.history.pushState(null, '', '/demo');
    expect(isDemoMode()).toBe(false);
    expect(isTestEnvironment('demo-reformstudiosync.devdemos.workers.dev')).toBe(false);
    expect(isTestEnvironment('localhost')).toBe(false);

    vi.stubEnv('VITE_BETA', 'false');
    expect(isDemoMode()).toBe(true);
    window.history.pushState(null, '', '/');
  });

  it('host nélkül az aktuális oldal hostját nézi (jsdom: localhost)', () => {
    expect(window.location.hostname).toBe('localhost');
    expect(isTestEnvironment()).toBe(true);
  });
});
