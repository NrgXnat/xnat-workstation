/**
 * The user guide as a website (VitePress).
 *
 * The guide itself stays plain Markdown in docs/user-guide, readable on GitHub as it is; this
 * folder only renders it. Nothing in the chapters is VitePress-specific.
 *
 * Where the site lives is set in ONE place, so moving the repository or adding a domain is a
 * settings change, not an edit across the guide:
 *   - DOCS_REPO  owner/name of the GitHub repository (default: the Actions repository, else
 *                danielmarcus/xnat-workstation). Used for the GitHub link, "Edit this page"
 *                and links from the guide to files outside it.
 *   - DOCS_BASE  the path the site is served under. '/xnat-workstation/' for a GitHub Pages
 *                project site (owner.github.io/xnat-workstation/); '/' for a custom domain.
 */
import { defineConfig } from 'vitepress';
import type MarkdownIt from 'markdown-it';

const REPO = process.env.DOCS_REPO || process.env.GITHUB_REPOSITORY || 'danielmarcus/xnat-workstation';
const BASE = process.env.DOCS_BASE || '/xnat-workstation/';
const BRANCH = process.env.DOCS_BRANCH || 'main';
const REPO_URL = `https://github.com/${REPO}`;

/**
 * The guide links to a few documents outside docs/user-guide (the tool reference, the link
 * format) with repository-relative paths, which work on GitHub. Those files are not part of the
 * site, so point such links at the file on GitHub instead.
 */
function outsideLinksToGitHub(md: MarkdownIt): void {
  const fallback = md.renderer.rules.link_open
    ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet('href');
    if (href && href.startsWith('../')) {
      // docs/user-guide/../x  →  docs/x
      const target = new URL(href, 'https://x/docs/user-guide/').pathname.slice(1);
      tokens[idx].attrSet('href', `${REPO_URL}/blob/${BRANCH}/${target}`);
      tokens[idx].attrSet('target', '_blank');
      tokens[idx].attrSet('rel', 'noreferrer');
    }
    return fallback(tokens, idx, options, env, self);
  };
}

const chapters: Array<[string, string]> = [
  ['01-introduction', '1. Introduction'],
  ['02-xnat-overview', '2. XNAT Overview'],
  ['03-installing-and-signing-in', '3. Installing and signing in'],
  ['04-finding-and-opening-images', '4. Finding and opening images'],
  ['05-viewing-images', '5. Viewing images'],
  ['06-layouts-and-mpr', '6. Layouts, multiple viewports and MPR'],
  ['07-annotation-concepts', '7. Annotation concepts'],
  ['08-segmenting-and-contouring', '8. Segmenting, contouring and measuring'],
  ['09-saving-and-recovery', '9. Saving, recovery and export'],
  ['10-modules', '10. Modules'],
  ['11-extensions', '11. Extensions'],
  ['12-settings', '12. Settings'],
  ['13-keyboard-shortcuts', '13. Keyboard shortcuts'],
  ['14-troubleshooting', '14. Troubleshooting and FAQ'],
  ['15-tool-reference', '15. Tool reference'],
];

export default defineConfig({
  title: 'XNAT Workstation',
  description: 'User guide for XNAT Workstation, the desktop viewer and annotation tool for XNAT.',
  lang: 'en',
  base: BASE,
  // The chapters: a link to docs/user-guide, made by link-guide.mjs before dev/build.
  srcDir: './guide',
  // The guide's contents page is README.md, so that GitHub shows it for the folder.
  rewrites: { 'README.md': 'index.md' },
  cleanUrls: true,
  lastUpdated: true,
  // Fail the build on a link to a page that does not exist.
  ignoreDeadLinks: false,
  head: [['meta', { name: 'robots', content: 'noindex' }]], // remove once the guide leaves draft
  vite: {
    // ./guide is a link to docs/user-guide (link-guide.mjs). Keeping the link's path makes the
    // pages' imports resolve from this package, not from the app's node_modules.
    resolve: { preserveSymlinks: true },
    // Inline (empty) PostCSS config: otherwise Vite finds the app's Tailwind setup at the
    // repository root and applies it to the site.
    css: { postcss: {} },
  },
  markdown: {
    config: (md) => outsideLinksToGitHub(md),
  },
  themeConfig: {
    siteTitle: 'XNAT Workstation',
    nav: [
      { text: 'User Guide', link: '/' },
      { text: 'Glossary', link: '/glossary' },
    ],
    sidebar: [
      {
        text: 'User Guide',
        items: [
          { text: 'Contents', link: '/' },
          ...chapters.map(([file, text]) => ({ text, link: `/${file}` })),
          { text: 'Glossary', link: '/glossary' },
        ],
      },
    ],
    outline: { level: [2, 3], label: 'On this page' },
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: REPO_URL }],
    editLink: {
      pattern: `${REPO_URL}/edit/${BRANCH}/docs/user-guide/:path`,
      text: 'Suggest a change to this page',
    },
    docFooter: { prev: 'Previous', next: 'Next' },
    footer: {
      message: 'Draft — not yet checked end to end against a release.',
    },
  },
});
