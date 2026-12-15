# Specification history

## Without a Trace touch input 2026-12-15

- Prepared a [game-side input patch](integration-assets/without-a-trace/ios-canvas-touch.patch) for the separate Without a Trace repository. On iOS Safari, `touch-action: pinch-zoom` and a canvas touch-move handler let native taps and swipes reach the game without panning the launcher viewport.

## Feed title bar controls 2026-12-15

- Reveal the theme selector and edit button on title-bar hover, tap or keyboard activation.

## Experience integration assets 2026-12-15

- Prepared version 1 metadata, square icons and portrait Feed covers for five external experiences. The handoff lists the published entry directories for the experience teams.

## Feed scroll loop 2026-12-15

- Wrap Feed scrolling from the last card to the first and from the first to the last.

## Feed scroll snapping 2026-12-15

- Center Feed cards when scrolling settles after a swipe, mouse wheel scroll or mouse drag.

## Feed theme label 2026-12-15

- Capitalized “Feed” in the theme menu.

## Home screen installation 2026-12-15

- Added a standalone web app manifest, launcher icons and a shared install control with Android and iOS instructions when the browser's install prompt is unavailable.
- Requested a black system status bar for the installed launcher on iOS.

## Feed likes and sharing 2026-12-15

- Moved feed titles above the artwork and added a reversible heart and share control below it, with browser-local counts seeded from 10 to 100.
- Added share links that open the feed on the selected experience card.
- Dismissed the copy confirmation after ten seconds.
- Used URL fragments such as `/#nemo` for share links.

## Default display mode 2026-12-15

- Experiences now launch in page mode when the active theme supports it, with the framed theme layout as the fallback.

## Feed theme 2026-12-15

- Added “feed”, a vertically scrollable theme with titled portrait covers for registered and test experiences. It supports touch swipes, mouse wheel and mouse drag, and launches experiences from the cards.
- Made “feed” the prototype’s default theme. A valid saved theme choice still takes precedence.
- Added the optional `previewImage` field to `experience.json`. Feed falls back to an icon in a portrait frame, then to a generic cover.

## Bureau app icon 2026-12-14

- Replaced Bureau’s folder fallback with a retro application window icon with right-aligned title-bar buttons.

## Transparent Nemo favicon 2026-12-14

- Removed the blue background from Nemo’s clownfish favicon.

## Launcher favicon discovery 2026-12-14

- Displayed discovered icons on registered and test tiles in all three prototype themes. The launcher tries the metadata override, page icon links and the origin favicon in order, with a theme fallback when images are unavailable.

## Nemo favicon 2026-12-14

- Added a clownfish favicon to Nemo’s standalone page.

## External catalogue entries 2026-12-14

- Accepted cross-origin HTTPS entries in the prototype catalogue using the existing sandboxed launch path.

## Compact Nemo page controls 2026-12-14

- Grouped Nemo’s page controls in one row of compact, warm-toned text buttons. The framed layout remains available through “Encadré”, and the active page layout no longer needs its own button.

## Nemo display controls 2026-12-14

- Nemo uses the active theme’s display controls in the framed layout and replaces the launcher’s display and close controls in page mode. Added session-scoped commands for page display visibility.

## Framed toolbar alignment 2026-12-14

- Anchored the framed display controls to the right while the experience title and loading indicator change. The close icon is the rightmost control in both framed and page layouts.

## Display controls in page mode 2026-12-14

- Added compact framed and fullscreen icons to the page overlay in all three themes. The available controls switch layouts without reloading the experience and stay independent of the close button.

## In-play launcher icons 2026-12-14

- Replaced the text controls during play with icons across Catalogue, Téléphone and Bureau. The × button closes the running experience and returns home, replacing the Accueil control. The controls retain French accessible labels.

## Test experiences on hosted launchers 2026-12-08

- Made preview controls available on hosted launchers. Test entries stay in browser storage for the launcher’s origin.

## Icon controls for test experiences 2026-12-08

- Replaced the preview text button with a pencil that toggles the URL form and per-tile trash controls.

## Redirects in experience discovery 2026-12-08

- Title discovery follows redirects to a final URL on the entry’s origin. It can read a directory page directly when the slash redirect lacks CORS headers, and resolves metadata beside the resulting page.

## Multiple test entries in the catalogue 2026-12-08

- Added local test entries to the same catalogue grid as registered experiences. The browser remembers multiple URLs and the test panel removes them individually. A previously saved single test entry is restored automatically.

## Externally hosted experience previews 2026-12-08

- Enabled HTTP and HTTPS URLs in the development preview. Cross-origin experiences use a sandboxed iframe and best-effort title and metadata discovery.

## Local experience preview 2026-12-08

- Added a mobile-friendly development preview for one same-origin experience, with browser-local persistence and removal independent of the JSON catalogue.

## Compact page close button 2026-12-08

- Replaced the page-mode close button’s visible text with a × icon and kept the French accessible label. The button is 1.5 rem square, or 1.75 rem on touch devices.

## Bureau theme 2026-12-08

- Added Bureau as a selectable prototype theme based on Piste B. It uses a retro catalogue window on desktop, a folder grid on mobile and the shared experience display controls.

## Default theme menu option 2026-12-08

- Replaced the separate theme reset button with “Défaut” in the theme menu. Selecting it clears the saved preference and resumes configured selection.

## Phone theme 2026-12-08

- Added a responsive Téléphone theme based on Piste A, with a desktop handset frame, a full-width mobile layout and app tiles for the local catalogue.
- Added home-screen theme selection and reset, with manual preferences saved on the device when storage is available.
- Shared the experience controls across both themes, including navigation visibility and the existing display modes.

## Default page close button 2026-12-08

- Added a launcher-owned close button over the full-size iframe in page mode.
- Added session-scoped messages to hide and restore the button. Nemo hides it while offering its own “Fermer” button.

## Theme controls for basic experiences 2026-12-08

- Enabled theme-supported page and fullscreen controls for experiences without metadata or messaging. Optional declarations apply to requests from the experience.
- Added browser Back as the local prototype’s way to leave page mode for experiences without their own page exit.

## Experience-only display modes 2026-12-08

- Hid all launcher UI in page and native fullscreen so the existing iframe fills the client area.
- Added Nemo’s page exit controls and assigned fullscreen exit to the browser. The launcher restores the prior layout after fullscreen ends.

## Nemo clownfish illustration 2026-12-07

- Gave Nemo’s animated fish a brighter orange body, dark-edged cream bands, rounded fins and a more expressive face.

## Nemo display demo 2026-12-07

- Added the local Nemo experience with an animated fish, pause control and support for all three display modes.
- Added launcher display negotiation and session-scoped display requests. Both the catalogue theme and the aquarium can request modes while the launcher preserves the running iframe.

## Local launcher and first theme 2026-12-07

- Added a static launcher and responsive catalogue theme. The launcher opens `hello-world` from an ID and URL, keeps the iframe mounted on resize, and removes it on “Accueil”.
- Documented how to serve the prototype locally.

## Standalone prototype fixture 2026-12-07

- Added `hello-world`, a standalone HTML page with responsive sample text and no launcher integration code or metadata.

## First local prototype scope 2026-12-07

- Agreed on one local test experience and two responsive themes to validate launch, iframe state on resize, immediate exit and switching themes at home.
- Deferred messaging, native fullscreen, cross-origin integration and production framework selection beyond the first prototype.

## Fullscreen scope decision 2026-12-07

- Limited launcher-controlled native fullscreen to running experiences in version 1.
- Confirmed immediate return home and cleanup of fullscreen entered for the experience, including late entry. Updated acceptance checks and theme guidance.

## Fullscreen request arbitration decision 2026-12-07

- Confirmed that newer valid theme or experience requests supersede pending fullscreen requests and that invalid requests preserve pending activation.
- Specified how the core handles late browser results and reports effective state. Added acceptance checks and removed the resolved arbitration question.

## Contract consistency review 2026-12-07

- Aligned the readiness example with optional application readiness and clarified when launcher navigation provides “Accueil”.
- Marked fullscreen request arbitration and fullscreen established before launch as open, and consolidated the associated decisions to review.
- Updated the workspace Git and theme inventory notes, clarified baseline built-in integration and linked the icon fallback order.

## Swiss design exploration 2026-11-24

- Added Style suisse as proposal 13 in the existing theme exploration document, with mobile/desktop descriptions and a comparison board following the existing format: sketches, direction A and direction B on mobile and desktop.

## GitHub Pages CORS guidance 2026-11-24

- Clarified that GitHub Pages normally supplies public wildcard CORS access without team configuration and does not support custom response-header configuration directly.
- Required verification of actual published HTML and optional JSON access, including custom-domain, redirect or proxy responses; limited header-configuration examples to hosts that support them.
- Updated the minimum and optional team checklists accordingly.

## Minimal catalogue and page discovery decision 2026-11-24

- Reduced catalogue entries to `id` and `url`, removing the title requirement.
- Defined display-name priority as optional JSON title, page title, then ID fallback; icon priority is JSON override, page icon links, root favicon, then generic fallback.
- Documented static HTML discovery, cross-origin CORS requirements and graceful fallback without blocking embedding or launch.
- Aligned team instructions, architecture, decisions and acceptance checks; left detailed favicon candidate selection and bounded discovery timing open.

## Experience team integration workflow 2026-11-24

- Replaced mandatory metadata-endpoint registration with published folder/page URLs; catalogue entries supply stable identity and launch URLs (title registration superseded by the minimal-catalogue decision above).
- Defined zero-code baseline integration, optional metadata and optional messaging, retaining default `theme` support and iframe compatibility requirements.
- Documented standalone development, launcher forks, integration testing and catalogue pull requests.
- Documented CORS for optional JSON separately from iframe embedding and message-origin validation, with hosting examples and troubleshooting.
- Aligned API defaults, architecture, decisions and acceptance checks; retained proposed schema/discovery details and bounded-fetch timing as open implementation choices.

## Loading feedback decision 2026-11-24

- Confirmed non-blocking “Chargement…” with “Accueil” available, cleared by optional `experience.ready` or after a short delay without claiming successful loading.
- Kept messaging optional and distinguished indicator dismissal from failure detection and protocol acknowledgement.
- Confirmed French feedback with “Réessayer” and “Accueil” for identified loading failures; aligned API, integration guidance and acceptance checks.
- Left the exact loading-indicator delay open.

## Immediate exit decision 2026-11-24

- Confirmed immediate close through the same cleanup path for “Accueil” and valid experience exit requests, without confirmation or a save-before-close handshake in version 1.
- Confirmed experience-owned saving during play and restoration on a fresh launch; the launcher does not wait for saving at exit.
- Aligned the API, team checklist and acceptance checks, and removed the resolved exit-policy question.

## Theme preference decision 2026-11-24

- Confirmed configured default or enabled automatic selection, with valid saved manual choices taking precedence when manual selection is allowed.
- Confirmed device-local preference persistence and “Réinitialiser le thème” to clear it and resume configured selection.
- Defined fallback to configured selection for unavailable storage or an unavailable choice, retaining home-only theme switching.
- Aligned the proposed architecture configuration, decisions, theme guidance and acceptance checks; left storage technology and viewport rules open.

## Theme switching decision 2026-11-24

- Confirmed theme selection and switching on the home screen, keeping the active theme throughout a running experience.
- Confirmed responsive adaptation within that theme while preserving the iframe, with requested theme switches deferred until returning home.
- Aligned architecture, theme guidance and acceptance checks; kept selection precedence, persistence, breakpoint and home-screen reevaluation timing open.

## Display defaults decision 2026-11-24

- Confirmed initial common `theme`, otherwise common `page`; block incompatible launches and offer a compatible installed theme where available.
- Confirmed fullscreen entry-failure fallback to common `page`, otherwise common `theme`, and restoration of the prior non-fullscreen layout on browser fullscreen exit.
- Clarified iframe preservation across all display transitions and aligned decisions, API status, theme guidance and acceptance checks.
- Removed the resolved display-defaults question while retaining pending-request and pre-existing fullscreen ownership questions.

## Recovery decision 2026-11-24

- Confirmed that hidden navigation needs no additional launcher recovery control; refresh the launcher or close and relaunch the installed PWA if stuck.
- Specified restart at home without automatically reopening the experience, while retaining the normal experience-owned exit requirement.
- Kept known unstable experiences out of the launchable catalogue until fixed, without adding automatic stability detection.
- Updated the API, product acceptance checks, integration and theme guidance, and removed the resolved recovery-control question.

## Workspace review 2026-11-24

- Recorded existing local Git history on `main`, no configured remote and the requirement for separate authorisation of further commits and publication.
- Clarified that metadata preserves supplied titles, including English titles, and removed an unsupplied content summary from the named experience example.
- Kept `prod` as a deployment example rather than a selected publication branch.
- Identified unresolved recovery-control, handshake, request-arbitration and pre-existing fullscreen behaviour in the open questions without confirming new protocol decisions.

## Consolidated starter 2026-11-24

- Collected the current specification into topic-based canonical Markdown documents.
- Preserved the 12-theme exploration dossier with sketches and two visual directions per theme, each on mobile and desktop.
- Preserved earlier phone sketches and graphical explorations as historical design context.
- Recorded the move from a phone launcher to interchangeable responsive themes.
- Included navigation hide/show and experience exit messages.
- Included theme/page/native fullscreen display modes, capability negotiation between theme and experience, theme-triggered changes and core mediation.
- Separated confirmed product direction from technical proposals and open questions.
- Added Codex continuation instructions and Git preparation guidance. No implementation or remote repository exists in this package.
