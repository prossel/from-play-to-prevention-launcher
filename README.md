# From Play to Prevention Launcher

Specification starter project, consolidated from the design discussion on 24 November 2026.

This folder brings together the specification, API, theme proposals, image assets and a local launcher prototype. The production framework remains open.

## Run the local prototype

From the repository root, serve the static files with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open `http://127.0.0.1:8000/` and select “Hello world”. Resize the browser during play and select × (“Fermer l’expérience”) to close it and return home. The same experience opens directly at `http://127.0.0.1:8000/apps/hello-world/`. The prototype’s catalogue also accepts external HTTPS experiences that permit iframe embedding.

On the Feed home screen, hover over the title bar or tap it to reveal “Thème” and the pencil button. Use “Thème” to switch between “Catalogue”, “Téléphone”, “Bureau” and “Feed”. The phone theme follows [Piste A](docs/design/theme-proposals.md#02-téléphone-fictif), with a desktop handset frame and a full-width mobile layout. Bureau follows [Piste B](docs/design/theme-proposals.md#03-bureau-numérique), with a retro catalogue window on wide screens and a grid of app shortcuts on mobile. The Feed theme shows titled portrait cards you can swipe through on mobile or scroll through with a mouse wheel or drag on desktop. Select a card to launch its experience. The prototype remembers your choice when browser storage is available. Select “Défaut” in the same menu to clear your choice and return to “Feed”, the default theme.

In the feed, select the heart to like or unlike a card, or select the share icon to share a link directly to that card. The prototype stores the heart state and counts in the current browser. See [feed cards and sharing](docs/specification.md#feed-cards-and-sharing).

On a phone, open the HTTPS-hosted launcher and select “Installer” next to the theme selector. The browser opens its install prompt when available, or the launcher shows the steps for adding it to the home screen. See [PWA, viewport and fullscreen](docs/specification.md#pwa-viewport-and-fullscreen).

Experiences open in page mode by default. Open “Nemo” to try its “Encadré”, “Plein écran” and “Fermer” controls. Select “Encadré” to switch to the framed layout and use the theme’s “Page entière” icon to return to page mode. In fullscreen, use the browser’s exit control, commonly Escape, to restore the prior mode. Pause the fish before switching to see that its state is preserved.

“Hello world” uses the launcher’s overlay controls with zero experience integration. Select × to close the experience and return home. From page mode, either the “Encadré” icon or browser Back switches to the framed layout.

To try an unregistered app on a local or hosted launcher, select the pencil labelled “Tester une expérience” and paste its published URL, or enter a path on the launcher’s origin. Select “Ajouter” to see it alongside the existing experiences on the home screen. Your browser remembers test entries for that launcher origin across refreshes. To remove one, open the pencil controls and select the trash icon on its tile. See [local experience preview](docs/experience-integration.md#local-experience-preview) for hosting requirements and testing on a phone.

## Start here

1. Read [decisions](docs/decisions.md) for the agreed direction.
2. Read the [specification](docs/specification.md) and [architecture](docs/architecture.md).
3. Experience teams: start with the [minimum integration and fork/PR workflow](docs/experience-integration.md). Review the [API](docs/api.md) only for optional messaging; theme authors should read the [theme guide](docs/theme-development.md).
4. Use [open questions](docs/open-questions.md) to decide what to refine next.
5. Browse the [13 theme proposals](docs/design/theme-proposals.md) or the [original twelve-theme visual dossier PDF](docs/design/Theme_Explorations.pdf).

## Important distinctions

- The launcher is modular and themeable; it is not committed to a phone presentation.
- The active theme declares the modes it can offer. Optional experience declarations govern requests made by the experience. The core mediates both.
- Page and fullscreen give the iframe the full client area. Page mode overlays a close button by default. The navigation preference applies in theme mode.
- Source structure, module hooks, metadata and protocol examples are proposals, not implemented code.
- Development documentation and identifiers are English. Interface controls/content target French-speaking users. Keep the supplied project titles unchanged.
- The visual dossier predates display-mode negotiation. It is a visual exploration, not the authoritative behaviour specification; the Markdown contracts take precedence.

## Continue in Codex

Open this extracted folder as the workspace. AGENTS.md gives the working constraints. A ready-to-use continuation prompt is in [CODEX_START.md](CODEX_START.md).

## Git and GitHub

At the workspace check on 7 December 2026, Git was already initialised on `main`, tracking `origin/main`. The GitHub publication details still require separate confirmation.

Further commits, remote repository creation and publication require separate user authorisation. Use the actual repository URL once selected; do not infer it from the project name.

Review the included images and PDF against your repository's asset policy before publication. No license is assumed or granted for the project by this starter package.

## Folder map

| Path | Purpose |
| --- | --- |
| docs/specification.md | Product, lifecycle and acceptance criteria |
| docs/architecture.md | Core/theme boundaries and proposed future source layout |
| docs/api.md | Navigation, display negotiation, messages and examples |
| docs/experience-integration.md | Team quick start, folder-URL registration, optional features, fork/PR workflow and CORS |
| docs/theme-development.md | Theme authoring responsibilities |
| docs/decisions.md | Confirmed direction |
| docs/open-questions.md | Choices still requiring review |
| docs/design/ | Thirteen theme proposals, the original twelve-theme PDF and historical phone explorations |
| docs/references.md | Technical links already used in the discussion |
| CHANGELOG.md | Specification baseline history |

Use Markdown as the editable source. Avoid duplicating API definitions in other documents; link to the authoritative contract instead.
