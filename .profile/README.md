# Phantom Wisp profile maintenance

Run from a checkout with Node.js 20+ and an authenticated GitHub CLI:

```sh
node .profile/refresh.mjs
```

The script refreshes cards from public GitHub repository data and composes the
README using `.profile/templates/README.md`. It never queries private repository
names, code or language totals. Contributions use GitHub's aggregate calendar.
No credential is stored in the repository.

- `profile.json`: card text, project links and technology groups.
- `.profile/refresh.mjs`: exact dark/light Phantom Wisp palettes and composition.
- `.profile/templates/README.md`: project descriptions and showcase layout.
- `media/phantom-wisp-{dark,light}.svg`: original vector header, with reduced-motion support.
- `media/*-preview.gif`: silent 6-second excerpts from already-public portfolio videos.
  Each links to the full video with playback controls and sound.
- `PROJECTS.md`: existing project notes; never generated or overwritten.

Video previews are GIF images for reliable README display. Use the portfolio for
the full videos. Light and dark appearances have separate SVG palettes.

The optional daily workflow is prepared at `.profile/expressive-profile.yml`.
It is not installed under `.github/workflows`: the current CLI authorization cannot
write workflow files. Install it later through a workflow-authorized GitHub session.
Until then, run the refresh command manually when needed.

## Renderer provenance

`vendor/render.mjs` is bundled Expressive Profile from upstream commit
`0dacdd6b4cd8d649b71ace733afbfe1b92649955`. Its automatic CLI entrypoint is disabled,
the rendering functions are exported, and render accepts a palette callback.
The original fetch/write CLI is never called; the wrapper controls data access
and output. The MIT license and embedded-font licenses are retained here.
