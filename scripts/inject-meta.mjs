/**
 * Post-export HTML head patch for `expo export --platform web`.
 *
 * Expo emits a single fixed <head> with no way to inject metadata through
 * app.json, so tags are rewritten here after the bundle is written.
 *
 * The canonical URL is only emitted when EXPO_PUBLIC_SITE_URL is set. Guessing a
 * domain would ship a wrong canonical to every crawler, so it is omitted rather
 * than fabricated.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');
const INDEX = resolve(process.cwd(), 'dist/index.html');

const escape = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const app = JSON.parse(await readFile(resolve(process.cwd(), 'app.json'), 'utf8')).expo;
const title = `${app.name} — Réservation de lavage automobile en Tunisie`;
const description =
  process.env.EXPO_PUBLIC_SITE_DESCRIPTION?.trim() ||
  'Trouvez une station de lavage, réservez votre créneau et suivez votre véhicule en temps réel. Plus de 28 centres partenaires au Grand Tunis.';

const tags = [
  `<meta name="description" content="${escape(description)}" />`,
  `<meta name="theme-color" content="#0A2540" />`,
  `<meta property="og:type" content="website" />`,
  `<meta property="og:site_name" content="${escape(app.name)}" />`,
  `<meta property="og:title" content="${escape(title)}" />`,
  `<meta property="og:description" content="${escape(description)}" />`,
  `<meta property="og:locale" content="fr_TN" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  `<meta name="twitter:title" content="${escape(title)}" />`,
  `<meta name="twitter:description" content="${escape(description)}" />`,
];

if (SITE_URL) {
  tags.push(`<link rel="canonical" href="${escape(SITE_URL)}/" />`);
  tags.push(`<meta property="og:url" content="${escape(SITE_URL)}/" />`);
  tags.push(`<meta property="og:image" content="${escape(SITE_URL)}/icon.png" />`);
  tags.push(`<meta name="twitter:image" content="${escape(SITE_URL)}/icon.png" />`);
  console.log(`  canonical + og:image emitted for ${SITE_URL}`);
} else {
  console.warn('  EXPO_PUBLIC_SITE_URL unset -> canonical and og:image OMITTED (not guessed)');
}

let html = await readFile(INDEX, 'utf8');
html = html.replace(/<html[^>]*lang="[^"]*"/i, '<html lang="fr"').replace(/<html(?![^>]*lang=)/i, '<html lang="fr"');
html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escape(title)}</title>`);
html = html.replace('</head>', `  ${tags.join('\n  ')}\n  </head>`);

await writeFile(INDEX, html, 'utf8');
console.log(`  injected ${tags.length} head tags into dist/index.html (lang="fr")`);