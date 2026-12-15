# Decisions

Baseline consolidated on 24 November 2026. These decisions describe the discussion, not shipped functionality.

| Decision | Current direction |
| --- | --- |
| Phase | Implement the agreed local prototype while continuing to refine the production specification. |
| First prototype | Validate local launch, responsive resizing, exit and home-screen theme switching with one test experience and two responsive test themes. See [first local prototype](specification.md#first-local-prototype). |
| Audience | French-speaking young people aged 12-16, within From Play to Prevention. |
| Languages | English development and technical documentation; French product controls and content. Preserve supplied experience titles. |
| Presentation | Modular themes; phone is optional. No graphic identity selected. |
| Feed theme | Use “Feed” as the local prototype’s default theme, with portrait launch cards that loop in both directions and snap to the vertical center of the scroll area. See [launcher acceptance checks](specification.md#launcher-acceptance-checks). |
| Feed reactions and sharing | Put the title at the top of each card and the like and share controls at the bottom. Keep the reversible like and both counters in the browser for the prototype, starting each counter at a random value from 10 to 100. Shared links open the target card in the feed. See [feed cards and sharing](specification.md#feed-cards-and-sharing). |
| Devices | Responsive mobile and desktop use. |
| Home screen installation | Provide a standalone web app manifest and an install control with browser-specific guidance when an in-page prompt is unavailable. See [PWA, viewport and fullscreen](specification.md#pwa-viewport-and-fullscreen). |
| Theme choice | Use the configured default unless automatic selection is enabled; a valid saved manual choice takes precedence when manual selection is allowed. See [theme preferences](specification.md#theme-preferences). |
| Theme preference | Remember manual choices on the device. “Défaut” in the theme menu clears the preference. Unavailable storage or an unavailable choice falls back to configured selection. |
| Theme switching | Select and switch themes at home. Keep the active theme during play; adapt it to viewport changes while preserving the iframe, and defer requested theme switches until home. See [specification](specification.md#theme-selection-during-play). |
| Launcher ownership | Separate repository, GitHub Pages deployment, optional dedicated domain. |
| Experience ownership | Independent team repositories and independently deployed static web applications. |
| Built-in apps | Launcher may host apps in subfolders using the same metadata and iframe contract. |
| Catalogue | Keep catalogue entries to `id` and published folder/page `url`. Discover names and favicons from the page, with optional JSON overrides and safe fallbacks. Experience metadata is optional; no team source repositories are merged. See [integration](experience-integration.md). |
| Minimum integration | No launcher-specific experience code, SDK or metadata file required. Standalone responsive experiences must permit iframe embedding. The theme can offer page and fullscreen. |
| Team workflow | Develop independently, fork the launcher, add the published URL to its catalogue, test, then submit the catalogue addition by pull request. |
| Local preview | Local and hosted launchers let users add, launch and individually remove test experiences on mobile and desktop. Test entries use the same tiles as registered experiences, survive refresh in the same browser and leave the published catalogue unchanged. See [local experience preview](experience-integration.md#local-experience-preview). |
| Publication | Push to a dedicated branch such as prod can trigger each site's deployment. |
| Running apps | Iframe within the launcher; new-tab launch is only an optional fallback. |
| Loading | In `theme`, show non-blocking “Chargement…” with the close control available. Optional `experience.ready` clears it. See [loading feedback and failures](specification.md#loading-feedback-and-failures). |
| Exit | The close control in theme or page mode and valid experience exit requests close the experience and return home immediately through the same cleanup path, without a confirmation dialog or save-before-close handshake in version 1. |
| Progress on exit | Each experience saves during play if needed; reopening creates a fresh iframe and resumes only what the experience itself saved and restores. See [specification](specification.md#leaving-is-not-pausing). |
| Navigation | Experience can request hide/show for the theme navigation. No separate immersive metadata capability. |
| Recovery | No additional launcher recovery control when navigation is hidden. If stuck, refresh the launcher page or close and relaunch the installed PWA to return home. |
| Unstable experiences | Keep known unstable experiences out of the launchable catalogue until fixed; no automatic stability-detection mechanism is required. |
| Display | Page and native fullscreen fill the client area with the iframe. Page overlays available display controls. See the [API](api.md#flexible-experience-display-api) for exit behaviour. |
| Page close | The launcher overlays a close button by default. An experience can hide it once its own close control works. See the [API](api.md#page-close-button). |
| Page display controls | An experience can replace the launcher’s overlay display controls in page mode once its own controls work. See the [API](api.md#page-display-controls). |
| Display support | Theme controls are available according to the theme and browser. An experience’s optional declaration only governs its own requests. A policy for experiences that need to forbid modes is deferred. |
| Initial display | Start in `page` when the active theme supports it, with `theme` as the fallback. See [API](api.md#supported-modes-and-launcher-mediation). |
| Fullscreen scope | In version 1, the launcher offers native fullscreen during play. Returning home closes the experience immediately and ends fullscreen entered for it. See [API](api.md#fullscreen-transitions-and-restoration). |
| Fullscreen fallback | If fullscreen entry fails, use the theme’s `page` layout when supported, otherwise `theme`. Leaving fullscreen restores the previous layout. See [API](api.md#fullscreen-transitions-and-restoration). |
| Fullscreen request arbitration | A newer valid request from either caller supersedes pending fullscreen. Invalid requests leave it pending. The core reconciles late browser results with the current session and reports the effective mode. See [API](api.md#fullscreen-request-arbitration). |
| Display control | Theme controls and experience requests are mediated by one core manager. |
| Availability | Core supplies compatible modes; theme can hide or disable unavailable controls. |
| State preservation | Changing display mode must not reload the experience. |
| Browser limits | Native fullscreen is conditional; effective state and fallback must be explicit. |
| Future interactions | Shared notes/gallery and cross-app story state are possible, not yet specified. |

API names, message envelopes, session tokens, metadata defaults and the selection configuration schema are draft technical proposals documented in their respective contracts. They can be refined without revisiting the product decisions above. The theme preference storage mechanism remains open.
