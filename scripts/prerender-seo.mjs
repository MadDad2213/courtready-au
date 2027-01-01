import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
const GUIDES_DATA_PATH = path.resolve(ROOT_DIR, 'src/pages/guidesData.ts');
const START_DATA_PATH = path.resolve(ROOT_DIR, 'src/pages/startData.ts');

// Canonical production origin (override via SITE_URL env var for custom domains).
const baseDomain = (process.env.SITE_URL || 'https://courtready-au.pages.dev').replace(/\/+$/, '');

const SHARE_IMAGE_TAGS = [
  `    <meta property="og:image" content="${baseDomain}/og-image.png" />`,
  '    <meta property="og:image:width" content="1200" />',
  '    <meta property="og:image:height" content="630" />',
  '    <meta property="og:image:alt" content="CourtReady AU: free offline court bundle builder" />',
  `    <meta name="twitter:image" content="${baseDomain}/og-image.png" />`,
].join('\n');

function loadArticleRoutes(dataPath, basePath) {
  const source = fs.readFileSync(dataPath, 'utf8');
  const articleBlockRe =
    /slug:\s*'([^']+)'[\s\S]*?title:\s*'([^']+)'[\s\S]*?metaDescription:\s*\n?\s*'([^']+)'[\s\S]*?lastReviewed:\s*'([^']+)'/g;
  const routes = [];
  let match;
  while ((match = articleBlockRe.exec(source)) !== null) {
    const [, slug, title, description, lastReviewed] = match;
    routes.push({
      path: `${basePath}/${slug}`,
      title: `${title} | CourtReady AU`,
      headline: title,
      description,
      schemaType: 'Article',
      dateModified: lastReviewed,
      priority: '0.8',
    });
  }
  if (routes.length === 0) {
    throw new Error(`Could not extract page metadata from ${dataPath}`);
  }
  return routes;
}

const ROUTES = [
  {
    path: '/app',
    title: 'CourtReady AU Workspace — Offline FCFCOA Bundle Builder',
    headline: 'CourtReady AU Workspace',
    description:
      '100% on-device Australian family law court bundle builder. Merge PDFs, label annexures, run Rule 5.08 checks, and split bundles under 30MB for ComCourts.',
    schemaType: 'SoftwareApplication',
    priority: '0.9',
  },
  {
    path: '/support',
    title: 'Australian Family Law, Crisis & Support Directory | CourtReady AU',
    headline: 'Australian Family Law, Crisis & Support Directory',
    description:
      'Verified national and state/territory DFV, crisis, emergency housing, Legal Aid, Women’s Legal Services, ATSILS, and FASS contacts across Australia.',
    schemaType: 'WebPage',
    priority: '0.9',
  },
  {
    path: '/programs',
    title: 'Australian Family Court Programs & Courses Directory | CourtReady AU',
    headline: 'Australian Family Court Programs & Courses Directory',
    description:
      'Verified national and state/territory providers for parenting courses, Children’s Contact Services (CCS), AOD/rehab, behaviour change programs, and FDR mediation.',
    schemaType: 'WebPage',
    priority: '0.9',
  },
  {
    path: '/guides',
    title: 'Plain-English Family Court Guides | CourtReady AU',
    headline: 'Plain-English Family Court Guides',
    description:
      'Plain-English guides for self-represented litigants: splitting PDFs under 30MB for ComCourts, FCFCOA Rule 5.08 limits, annexure labelling, and court prep checklists.',
    schemaType: 'CollectionPage',
    priority: '0.9',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | CourtReady AU',
    headline: 'Privacy Policy',
    description:
      'How CourtReady AU handles your information: your documents and case details stay on your device, with no account required and no uploads, analytics or tracking.',
    schemaType: 'WebPage',
    priority: '0.5',
  },
  {
    path: '/start',
    title: 'Start Here: Lodging With the Family Court | CourtReady AU',
    headline: 'Start here: lodging with the family court',
    description:
      'Never lodged anything with the family court before? Plain-English steps for parenting, property, divorce, consent orders and responding to court papers in Australia.',
    schemaType: 'CollectionPage',
    priority: '0.9',
  },
  ...loadArticleRoutes(START_DATA_PATH, '/start'),
  ...loadArticleRoutes(GUIDES_DATA_PATH, '/guides'),
];

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildJsonLd(route) {
  const canonicalUrl = `${baseDomain}${route.path}`;
  if (route.schemaType === 'Article') {
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: route.headline,
      description: route.description,
      inLanguage: 'en-AU',
      dateModified: route.dateModified,
      url: canonicalUrl,
      publisher: {
        '@type': 'Organization',
        name: 'CourtReady AU',
      },
    };
  }
  if (route.schemaType === 'SoftwareApplication') {
    return {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'CourtReady AU',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web',
      inLanguage: 'en-AU',
      url: canonicalUrl,
      description: route.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'AUD',
      },
    };
  }
  return {
    '@context': 'https://schema.org',
    '@type': route.schemaType,
    name: route.headline,
    description: route.description,
    inLanguage: 'en-AU',
    url: canonicalUrl,
  };
}

function buildFallbackBody(title, description) {
  return `<div id="root"><main style="max-width:760px;margin:48px auto;padding:0 20px;font-family:system-ui,sans-serif;color:#1F2937"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p><p><a href="/">Home</a> · <a href="/start">Start Here</a> · <a href="/guides">Guides</a> · <a href="/programs">Programs</a> · <a href="/support">Crisis &amp; Support</a> · <a href="/privacy">Privacy</a> · <a href="/app">Open App — Free</a></p></main></div>`;
}

function replaceMeta(html, route) {
  const safeTitle = escapeHtml(route.title);
  const safeDesc = escapeHtml(route.description);
  const canonicalUrl = `${baseDomain}${route.path}`;
  const jsonLd = JSON.stringify(buildJsonLd(route), null, 2);

  let next = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta name="description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`,
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`,
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`,
    )
    .replace(
      /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">\n${jsonLd}\n    </script>`,
    )
    .replace(
      /<div\s+id="root"><\/div>/i,
      buildFallbackBody(route.headline, route.description),
    );

  const headExtras = [
    `    <meta property="og:url" content="${canonicalUrl}" />`,
    SHARE_IMAGE_TAGS,
    `    <meta name="twitter:url" content="${canonicalUrl}" />`,
    `    <link rel="canonical" href="${canonicalUrl}" />`,
  ].join('\n');

  next = next.replace(/<\/head>/i, `${headExtras}\n  </head>`);
  return next;
}

if (!fs.existsSync(INDEX_HTML_PATH)) {
  throw new Error(`Missing ${INDEX_HTML_PATH}. Run vite build first.`);
}

const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
fs.writeFileSync(
  INDEX_HTML_PATH,
  baseHtml
    .replace(
      /<\/head>/i,
      `    <meta property="og:url" content="${baseDomain}/" />\n${SHARE_IMAGE_TAGS}\n    <meta name="twitter:url" content="${baseDomain}/" />\n    <link rel="canonical" href="${baseDomain}/" />\n  </head>`,
    )
    .replace(
      /<div\s+id="root"><\/div>/i,
      buildFallbackBody(
        'CourtReady AU',
        'Free offline Family Court App for Australia. Build FCFCOA bundles, run Rule 5.08 checks, and split oversized PDFs under 30MB for ComCourts — 100% on-device.',
      ),
    ),
  'utf8',
);

for (const route of ROUTES) {
  const outDir = path.join(DIST_DIR, route.path.replace(/^\/+/, ''));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), replaceMeta(baseHtml, route), 'utf8');
}

const notFoundHtml = baseHtml
  .replace(/<title>[\s\S]*?<\/title>/i, '<title>Page not found | CourtReady AU</title>')
  .replace(
    /<div\s+id="root"><\/div>/i,
    buildFallbackBody(
      'Page not found',
      'That page could not be found. Browse CourtReady AU guides, crisis support lines, or open the offline bundle builder.',
    ),
  );
fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
const urls = [
  { loc: `${baseDomain}/`, priority: '1.0' },
  ...ROUTES.map((r) => ({
    loc: `${baseDomain}${r.path}`,
    priority: r.priority,
  })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <changefreq>monthly</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

fs.writeFileSync(sitemapPath, sitemapXml, 'utf8');
console.log(
  `Prerendered ${ROUTES.length} static SEO route shells, dist/404.html, and updated dist/sitemap.xml.`,
);
