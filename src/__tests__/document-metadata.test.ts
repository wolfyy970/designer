import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('document metadata', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

  it('uses Designer as the browser title', () => {
    expect(html).toContain('<title>Designer</title>');
    expect(html).not.toContain(`<title>${'Auto'} ${'Designer'}</title>`);
  });

  it('publishes current Open Graph, Twitter, and favicon metadata', () => {
    const expectedDescription =
      'Coding agents stop at plausible UI. Designer works through a UX process first.';

    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
    expect(html).toContain(`content="${expectedDescription}"`);
    expect(html).toContain(
      '<meta property="og:image" content="https://try-designer.vercel.app/og-image.png" />',
    );
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).toContain(
      '<meta name="twitter:image" content="https://try-designer.vercel.app/og-image.png" />',
    );
    expect(existsSync(new URL('../../public/og-image.png', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../../public/favicon.svg', import.meta.url))).toBe(true);
  });
});
