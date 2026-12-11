# User guide website

Renders [`docs/user-guide`](../user-guide/README.md) as a website with
[VitePress](https://vitepress.dev). The guide stays plain Markdown — write and review it there;
this folder only holds the site's configuration. It is a separate npm package so that its
dependencies never reach the app.

## Preview it on your computer

```bash
cd docs/site
npm ci
npm run dev        # live preview at http://localhost:5173/xnat-workstation/, reloads as you edit the guide
npm run build      # the finished site, in .vitepress/dist; fails on a link to a missing page
npm run preview    # serve that build at http://localhost:4173/xnat-workstation/
```

`dev`, `build` and `preview` first create `guide`, a link to `../user-guide` (`link-guide.mjs`),
which the site is built from. It is ignored by git.

## Publishing

`.github/workflows/docs-site.yml` builds the site for every pull request that touches the guide
(the built site is attached to the run as the `user-guide-site` artifact) and publishes it to
GitHub Pages on each push to `main`, or when run by hand from the Actions tab.

One-time setup: **Settings › Pages › Build and deployment › Source: GitHub Actions**. The site is
then at `https://<owner>.github.io/xnat-workstation/`.

That also creates the `github-pages` environment, which by default lets only `main` publish. To
publish another branch (a draft, for review), allow it under **Settings › Environments ›
github-pages › Deployment branches and tags**, or lift the restriction for a while. If that page
fails to save, the same change through the GitHub CLI:

```bash
gh api -X PUT repos/<owner>/xnat-workstation/environments/github-pages -F "deployment_branch_policy=null"
```

Put the restriction back (**Selected branches and tags**, with `main`) afterwards. A publish job
that was already waiting on the environment does not pick up the change; the next push starts a
new run, which replaces it.

## Moving the repository or adding a domain

Nothing in the guide or the configuration names the repository's owner: the workflow passes the
repository it runs in (`DOCS_REPO`), and the site's path follows the repository name. So:

- **After moving the repository** (for example to NrgXnat), turn Pages on again in the new
  repository (the setup above) and re-run the workflow. The address changes to
  `https://<new owner>.github.io/xnat-workstation/`; GitHub does not redirect the old Pages
  address, so update any links to it.
- **For a custom domain** (for example a subdomain of xnat.org), add it under
  **Settings › Pages › Custom domain**, have the domain's DNS point at GitHub Pages, and set the
  Actions variable `DOCS_BASE` to `/` (**Settings › Secrets and variables › Actions ›
  Variables**), since the site is then served from the domain's root.

Remove the `noindex` line in `.vitepress/config.mts`, and the draft footer, when the guide is
ready to be found by search engines.
