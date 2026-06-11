import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');

describe('real business info (nothing fabricated)', () => {
  it('shows the verified phone number, linked as tel:', () => {
    expect(html).toContain('(770) 772-7007');
    expect(html).toContain('tel:+17707727007');
  });

  it('shows the verified street address', () => {
    expect(html).toContain('4005 Old Milton Pkwy STE 105');
    expect(html).toContain('Alpharetta, GA 30005');
  });

  it('contains no placeholder/fabricated content', () => {
    const lower = html.toLowerCase();
    for (const banned of ['lorem ipsum', 'example.com', 'placeholder', 'your text here', '555-', 'todo', 'fixme']) {
      expect(lower, `found banned string: ${banned}`).not.toContain(banned);
    }
  });

  it('does not invent an email address', () => {
    expect(html).not.toMatch(/mailto:/);
  });

  it('links only to the verified Facebook page', () => {
    expect(html).toContain(
      'facebook.com/p/Tryst-Hair-Salon-and-Boutique-Alpharetta-100063861038393'
    );
    expect(html).not.toContain('instagram.com');
  });
});

describe('structured data', () => {
  let ld;
  beforeAll(() => {
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(m).toBeTruthy();
    ld = JSON.parse(m[1]);
  });

  it('is a HairSalon with correct name and phone', () => {
    expect(ld['@type']).toBe('HairSalon');
    expect(ld.name).toBe('Tryst Hair Salon & Boutique');
    expect(ld.telephone).toBe('+17707727007');
  });

  it('has the correct address', () => {
    expect(ld.address.streetAddress).toBe('4005 Old Milton Pkwy STE 105');
    expect(ld.address.addressLocality).toBe('Alpharetta');
    expect(ld.address.addressRegion).toBe('GA');
    expect(ld.address.postalCode).toBe('30005');
  });

  it('declares the five open days, matching js/hours.js', async () => {
    const { HOURS } = await import('../js/hours.js');
    const spec = ld.openingHoursSpecification;
    expect(spec).toHaveLength(5);
    const toHHMM = (m) =>
      `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    for (const s of spec) {
      const entry = HOURS.find((h) => h.day === s.dayOfWeek);
      expect(entry, `day ${s.dayOfWeek}`).toBeTruthy();
      expect(s.opens).toBe(toHHMM(entry.open));
      expect(s.closes).toBe(toHHMM(entry.close));
    }
  });
});

describe('assets and references', () => {
  it('every referenced local asset exists on disk', () => {
    const refs = [
      ...html.matchAll(/(?:src|href)="(?!https?:|#|tel:|mailto:)([^"]+)"/g),
    ].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(10);
    for (const ref of refs) {
      expect(existsSync(join(root, ref)), `missing asset: ${ref}`).toBe(true);
    }
  });

  it('ships a complete favicon set', () => {
    for (const f of ['favicon.ico', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest']) {
      expect(existsSync(join(root, f)), `missing: ${f}`).toBe(true);
    }
  });

  it('all images have descriptive alt text', () => {
    const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    expect(imgs.length).toBeGreaterThan(8);
    for (const tag of imgs) {
      const alt = tag.match(/alt="([^"]*)"/);
      expect(alt, `img missing alt: ${tag.slice(0, 80)}`).toBeTruthy();
      expect(alt[1].length, `empty alt: ${tag.slice(0, 80)}`).toBeGreaterThan(8);
    }
  });

  it('lazy-loads below-the-fold images', () => {
    const lazyCount = (html.match(/loading="lazy"/g) || []).length;
    expect(lazyCount).toBeGreaterThanOrEqual(10);
  });
});

describe('page structure & accessibility basics', () => {
  it('has exactly one h1', () => {
    expect((html.match(/<h1[\s>]/g) || []).length).toBe(1);
  });

  it('has nav landmarks and labels', () => {
    expect(html).toContain('aria-label="Primary"');
    expect(html).toContain('aria-expanded');
  });

  it('external links use rel=noopener', () => {
    const externals = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map((m) => m[0]);
    for (const a of externals.filter((t) => t.includes('target="_blank"'))) {
      expect(a, `missing noopener: ${a.slice(0, 90)}`).toContain('noopener');
    }
  });

  it('the map iframe has a title', () => {
    expect(html).toMatch(/<iframe[^>]+title="[^"]{10,}/);
  });

  it('declares language and viewport', () => {
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('name="viewport"');
  });
});
