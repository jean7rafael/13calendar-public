import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const publicRoutes = ['/', '/learn', '/tools', '/moon', '/news', '/community', '/privacy', '/terms'];
// A resposta para um caminho desconhecido vem de 404.html na raiz, não de /404/.
const auxiliaryRoutes = [
  ['/widget', 'widget-page', 'noindex, follow'],
  ['/community-admin', 'community-admin-page', 'noindex, nofollow'],
  ['/community-remove', 'community-removal-page', 'noindex, nofollow'],
  ['/404', 'not-found', 'noindex, follow'],
];
const outputDirectory = resolve('dist/ssg');
const canonicalOrigin = 'https://13calendar.pages.dev';
// As rotas do Vue/SSG geram diretórios index.html. O Pages entrega cada
// diretório em /rota/ e redireciona /rota; sitemap e metadados usam a URL 200.
const canonicalPathForRoute = (route) => (route === '/' ? '/' : `${route}/`);
const routeStructuredDataTypes = {
  '/': ['WebSite', 'WebApplication'],
  '/learn': ['Article'],
  '/tools': ['WebApplication'],
  '/moon': ['Article'],
  '/news': ['CollectionPage'],
  '/community': ['CollectionPage'],
  '/privacy': ['WebPage'],
  '/terms': ['WebPage'],
};

function routeFile(route) {
  return resolve(outputDirectory, route === '/' ? 'index.html' : `${route.slice(1)}/index.html`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function checkRobots(html, route, expected) {
  const tags = [...html.matchAll(/<meta name="robots" content="([^"]+)"[^>]*>/gu)];
  assert(tags.length === 1 && tags[0][1] === expected, route + ': diretiva de indexação incorreta ou duplicada.');
}

const sitemap = await readFile('public/sitemap.xml', 'utf8');
const sitemapRoutes = [...sitemap.matchAll(/<loc>https:\/\/13calendar\.pages\.dev(\/[^<]*)<\/loc>/gu)].map(
  ([, route]) => route,
);

assert(
  JSON.stringify(sitemapRoutes) === JSON.stringify(publicRoutes.map(canonicalPathForRoute)),
  `O sitemap precisa conter as URLs finais das rotas SSG: ${publicRoutes.map(canonicalPathForRoute).join(', ')}.`,
);

const pageTitles = new Set();
const pageDescriptions = new Set();

for (const route of publicRoutes) {
  const html = await readFile(routeFile(route), 'utf8');
  const canonical = `${canonicalOrigin}${canonicalPathForRoute(route)}`;
  checkRobots(html, route, 'index, follow, max-image-preview:large');
  const titles = [...html.matchAll(/<title>([^<]+)<\/title>/gu)].map(([, title]) => title.trim());
  const descriptions = [
    ...html.matchAll(/<meta name="description" content="([^"]+)"[^>]*>/gu),
  ].map(([, description]) => description.trim());
  const structuredData = [
    ...html.matchAll(
      /<script[^>]+type=(?:"application\/ld\+json"|application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gu,
    ),
  ]
    .map(([, content]) => content)
    .join('\n');
  const structuredDataUrls = [...structuredData.matchAll(/"url"\s*:\s*"([^"]+)"/gu)]
    .map(([, url]) => url);

  assert(/<div id=(?:"q-app"|q-app)[ >]/u.test(html), `${route}: HTML Vue renderizado não encontrado.`);
  assert(/<h1[\s>]/u.test(html), `${route}: título visível (h1) não encontrado.`);
  assert(titles.length === 1, `${route}: deve existir exatamente um elemento title.`);
  assert(descriptions.length === 1, `${route}: deve existir exatamente uma descrição.`);
  assert(html.includes(`<link rel="canonical" href="${canonical}"`), `${route}: canonical ausente.`);
  assert(
    html.includes(`property="og:url" content="${canonical}"`),
    `${route}: Open Graph aponta para URL diferente da canônica.`,
  );
  assert(html.includes('property="og:title"'), `${route}: Open Graph title ausente.`);
  assert(html.includes('name="twitter:title"'), `${route}: Twitter title ausente.`);
  assert(structuredData, `${route}: JSON-LD ausente.`);
  assert(
    structuredDataUrls.includes(canonical),
    `${route}: dados estruturados apontam para URL diferente da canônica.`,
  );

  for (const type of routeStructuredDataTypes[route]) {
    assert(structuredData.includes(`"${type}"`), `${route}: JSON-LD ${type} ausente.`);
  }

  pageTitles.add(titles[0]);
  pageDescriptions.add(descriptions[0]);
}

assert(pageTitles.size === publicRoutes.length, 'Cada rota SSG precisa ter um title exclusivo.');
assert(
  pageDescriptions.size === publicRoutes.length,
  'Cada rota SSG precisa ter uma descrição exclusiva.',
);

for (const [route, marker, robots] of auxiliaryRoutes) {
  const file = route === '/404' ? resolve(outputDirectory, '404.html') : routeFile(route);
  const html = await readFile(file, 'utf8');
  assert(/<div id=(?:"q-app"|q-app)[ >]/u.test(html), route + ': HTML Vue ausente.');
  assert(html.includes(marker), route + ': conteúdo próprio ausente.');
  checkRobots(html, route, robots);
  assert(!html.includes('rel="canonical"'), route + ': canonical pública inesperada.');
  if (route === '/widget') {
    assert(!/<h1[\s>]/u.test(html), 'A página pública principal vazou para o widget.');
  }
  if (route === '/404') {
    assert(/<h1[\s>]/u.test(html), 'Título da página de erro ausente.');
  }
}

try {
  await access(routeFile('/404'));
  throw new Error('A página de erro não deve gerar uma pasta /404/.');
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

console.log('SSG auditado: ' + publicRoutes.length + ' páginas públicas, widget, administração, remoção e 404.');
