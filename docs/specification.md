# Launcher specification

Baseline consolidated on 24 November 2026. The local prototype implements part of the [first prototype scope](#first-local-prototype). See [decisions](decisions.md) for confirmed requirements and [open questions](open-questions.md) for remaining choices.

## Purpose and language

Build a modular, themeable launcher that brings together small prevention games and other interactive applications for French-speaking young people aged 12–16. Players explore situations involving digital social life, relationships, exclusion and cyberbullying through different experiences.

The launcher is an experience hub, not a single game. Each application can have its own narrative, visual style and technology.

**Development language is English:** code identifiers, filenames, API messages, technical documentation and development comments. **The product language is French:** launcher interface, application titles, descriptions, instructions, accessibility labels, errors and experience content. Use `lang="fr"` in published French pages. The English project name “From Play to Prevention” can remain the brand.

## Inspiration and product decisions

[Windows93](https://windows93.net/) inspires an explorable environment full of applications and unexpected uses. [It is as if you were doing work](https://pippinbarr.com/itisasifyouweredoingwork/) inspires familiar interface actions becoming playful experiences. Their retro appearance is not a requirement.

The agreed foundation is:

- A mobile-first modular launcher with interchangeable presentation themes.
- Each theme adapts to mobile and desktop; the fictional phone is one optional theme.
- Theme selection may use a configured default, automatic preselection, manual selection, or automatic preselection with a manual override.
- Responsive adaptation is required within each theme and is independent of theme selection.
- Select and switch themes on the home screen. Keep the active theme throughout an experience; apply any theme switch requested during play only after returning home.
- Each experience opens in an iframe inside that interface.
- The launcher provides a single × icon labelled “Fermer l’expérience” in its `theme` navigation. Display controls use icons with accessible French labels. Page and fullscreen fill the client area with the iframe. Page mode overlays available display controls and the [default close button](api.md#page-close-button).
- An experience may request that the bar be hidden once its own exit control is ready. No immersive capability declaration is required in metadata.
- The launcher has its own GitHub repository and GitHub Pages deployment, optionally on a dedicated domain.
- Independent teams own their repositories and publish their own applications, normally through GitHub Pages.
- Applications hosted in launcher subfolders use the same integration mechanism as external experiences.
- A catalogue registers only stable IDs and published experience folder or page URLs. Names and icons are discovered from the page, with optional metadata overrides. Metadata and launcher messaging are optional; see the [team integration guide](experience-integration.md).
- Teams develop independently, test integration in a launcher fork and submit their catalogue addition through a pull request.

## Layout sketches — visual design remains open

The following two French-language mockups are earlier explorations of the optional phone theme, not a required launcher layout. The product may use other themes or offer several themes. These mockups are intentionally low-fidelity, monochrome layout sketches. They illustrate content hierarchy, application placement and navigation only. Their hand-drawn appearance is a documentation convention, not a proposed product style. Colours, typography, illustrations, icon design, branding and decorative treatment remain undecided. The labels in these earlier sketches are illustrative. The current experience catalogue is: Tik Tak Tik Tak; The Secret of St Christophe; Marked; Without a Trace; Echo; Le groupe parallèle. Preserve the supplied titles even when they are in English.

### Mobile home screen

![French mobile launcher mockup](design/assets/phone-sketch-mobile-fr.png)

The interface uses the actual mobile display. Avoid adding a second simulated operating-system status bar or gesture indicator on the real device. The featured experience card and icon grid are proposed home-screen components.

### Desktop home screen

![French desktop launcher mockup](design/assets/phone-sketch-desktop-fr.png)

In this optional theme, the phone is the interaction area. The surrounding page remains neutral; any supporting content or visual treatment will be decided later. Fit the complete phone within the available height where practical; do not simply shrink text to fit a short desktop window. At constrained sizes, allow the layout to become the mobile presentation.

### Shared interaction rules

- Keep navigation in a dedicated layout row, never over important application controls.
- When the bar is hidden, the iframe expands into the released space and the experience responds to resizing.
- Use semantic buttons and links, visible keyboard focus, readable contrast and comfortably sized touch targets; aim for at least 44 × 44 CSS pixels for primary controls.
- Support touch, mouse and keyboard. Respect reduced-motion preferences.
- Do not make hover, a hidden gesture or a keyboard shortcut the only way to complete a task.
- Reserve space for real mobile safe areas and accommodate the on-screen keyboard.
- Preserve a coherent launcher identity without forcing applications to copy its visual style.

## Theme preferences

Use the configured default theme unless automatic selection is enabled. Automatic selection uses the configured viewport mapping, falling back to the default when no valid mapping is available.

The local prototype defaults to “Feed”.

When manual selection is allowed, remember the player's chosen theme on that device for later visits. A valid saved choice takes precedence over automatic selection. Offer “Défaut” in the theme menu to clear that preference and return to configured selection. Use automatic selection when enabled and the configured default otherwise.

If preference storage is unavailable or the chosen theme is no longer available, fall back to configured selection. Validate choices against the installed and enabled themes. These rules do not choose a storage technology, initial theme or viewport breakpoint.

## Theme selection during play

The selected theme stays active for the entire running experience. Viewport changes, including resizing and rotation, adapt that theme's responsive layout without replacing the theme or reloading, recreating or navigating the iframe. Any requested theme switch is deferred until the player returns home; it does not close the experience automatically.

Theme switching is separate from changing display mode within the active theme. The core continues to mediate display-mode requests through [api.md](api.md). The [theme preference rules](#theme-preferences), including resetting a preference, apply theme changes only at home. The compact/wide rule and automatic reevaluation timing at home remain open.

## Opening, running and leaving an application

### Default lifecycle

1. The player selects an icon.
2. The launcher records which icon opened the experience and shows loading feedback when starting in `theme`.
3. It creates a new iframe using the resolved entry URL and an accessible title using the resolved experience name, preserving supplied titles.
4. The experience runs within the available experience area.
5. The player uses a launcher exit button or the experience requests exit.
6. The launcher removes the iframe, clears session-specific listeners and state, restores navigation and shows the home screen.
7. Keyboard focus returns to the initiating icon when it is still present.

Remove the iframe rather than merely covering or hiding it; otherwise its sounds and execution can continue. An iframe being removed does not erase previously saved data or uninstall a service worker registered by the application.

Only the active iframe may change the launcher navigation preference. Reset it to visible for every new launch and whenever the iframe loads a new document. The preference applies in `theme` mode. Applications should normally keep internal navigation within the same document; reloading requires a new integration handshake.

### Loading feedback and failures

When opening an experience in `theme`, show non-blocking “Chargement…” feedback with the close control available. A valid optional `experience.ready` message from the active iframe clears the indicator. Baseline `theme` integration works without messaging.

If no ready signal arrives, dismiss the indicator after a short delay without claiming that the experience loaded successfully. Keep the iframe running; neither the absence of a ready signal nor expiration of that delay is a loading failure. The exact delay remains to be chosen. An iframe load event alone is not proof that the experience rendered successfully.

When a loading failure can be identified, end the failed launch and show French feedback such as “Impossible de charger cette expérience.” with “Réessayer” and “Accueil” in the launcher. Retry starts a fresh launch attempt using the normal lifecycle and cleanup rules. If the experience becomes stuck without a detectable failure, use the [recovery policy](#recovery-from-a-stuck-experience).

Loading feedback never blocks the close control or adds a permanent recovery control. The [display contract](api.md#flexible-experience-display-api) defines when the launcher UI is visible.

### Leaving is not pausing

In version 1, selecting “Fermer l’expérience” or receiving a valid experience exit request, closes the running application immediately through the same cleanup path. There is no confirmation dialog or save-before-close handshake, and the launcher does not wait for application saving before removing the iframe.

Opening the application again creates a fresh iframe. Progress resumes only from data the application itself saved and can restore. The launcher cannot automatically capture arbitrary application state. Applications that need progress persistence must save during play rather than rely on asynchronous work at exit. Unsaved in-memory progress is lost on close.

A save-before-close handshake is outside version 1; introducing it later would require a separate agreed protocol and timeout policy.

### Recovery from a stuck experience

If an experience becomes stuck after hiding its launcher exit control, refresh the launcher page or close and relaunch the installed PWA. The launcher starts at home and does not automatically reopen the stuck application. Unsaved in-memory progress is lost; previously saved data remains the application's responsibility.

Known unstable experiences are kept out of the launchable catalogue until fixed. This is a catalogue-maintenance decision, not an automatic stability-detection feature. The normal exit-control requirements remain in [api.md](api.md).

### New tabs and browser Back

An iframe is the normal launch mode. Opening a new tab can be an explicitly labelled fallback for an incompatible external project; it cannot preserve the launcher wrapper or guarantee an automatic return.

The launcher provides a close button in `theme` and a [close button](api.md#page-close-button) by default in `page`. For a basic experience in `page`, the local browser prototype also uses browser Back to restore the framed layout or return home if the theme has no framed layout. The launcher manages that history entry. Browser coverage and embedded navigation history remain open.

## PWA, viewport and fullscreen

The prototype provides a web app manifest requesting `display: "standalone"`, with launcher icons and a start URL and scope relative to the deployment directory. The installed icon opens the launcher home. Actual presentation depends on the browser and platform.

On iOS, the installed launcher requests a black system status bar, with the launcher content starting below it.

Offer “Installer” on the home screen across themes on iOS and Android and when the browser provides an in-page install prompt. Invoke that prompt from the player's click when available. For manual installation, explain the browser menu on Android and the Share menu on iOS. The iOS instructions direct users to Safari if their browser lacks the option. Hide the control in the standalone display and after the browser confirms installation. Serve the published launcher over HTTPS for the browser's install prompt.

| Mode | What it changes |
| --- | --- |
| Regular mobile browser | Launcher fills the available viewport; browser controls may remain |
| Installed PWA | Can remove normal browser navigation chrome, depending on platform |
| Navigation hidden | Hides only the launcher's navigation bar |
| API `page` mode | The iframe fills the client viewport. See the [display contract](api.md#flexible-experience-display-api) for exit behaviour. |
| API `fullscreen` mode | The iframe fills the native fullscreen viewport. The browser handles leaving fullscreen. |

Follow the [display and navigation API](api.md#flexible-experience-display-api) for launcher visibility, negotiated support and fullscreen fallback. All display transitions preserve the running iframe.

Use responsive viewport units and safe-area handling as appropriate. Test mobile browser toolbar changes, rotation and the software keyboard. An installed launcher does not automatically make external experiences available offline. Offline packaging and update coordination remain separate work.

## State, persistence and future interactions

Version 1 gives each application responsibility for its own state. Locally saved progress must handle unavailable or restricted storage gracefully. Applications sharing an origin should namespace keys using their stable ID; storage and permissions are not separated by repository path.

Cross-application continuity is a future extension: an experience might add a fictional image to Gallery or create a note in Notes. The launcher could mediate these actions through a separately defined data and message contract. No shared gallery, shared storage API, automatic pause/resume, completion dashboard or account system is currently specified.

## Feed cards and sharing

Place the experience title above its artwork and the like and share buttons with their counts below it. Start each count at an independently chosen integer from 10 through 100 and keep the values in the current browser. A liked card shows a filled heart and adds one to the count. Selecting the heart again clears it and removes that like.

Share a launcher link that opens the feed at the selected card. Catalogue cards use their stable ID as the URL fragment, for example `/#nemo`. Test cards use a fragment containing their encoded URL. The prototype uses the browser’s share sheet when available and offers to copy the link otherwise. Completing the share action or copying the link adds one to the local share count. A shared link opens the feed without changing the saved theme choice. A shared test card can be opened by recipients who can access its URL. It is available for that visit and can be saved through the usual preview form.

The “Lien copié.” confirmation disappears ten seconds after the link is copied.

## Launcher acceptance checks

| Scenario | Expected result |
| --- | --- |
| Built-in and external apps appear together | One consistent catalogue and opening behaviour |
| Tester adds multiple valid URLs on a narrow mobile screen | Each preview appears as a normal catalogue tile after the registered experiences and launches through the current theme. Add, launch and remove work with touch and keyboard across themes. |
| Tester toggles the pencil at home | The add form and trash icons on test tiles are shown or hidden together. Registered tiles have no trash controls. |
| Tester previews an externally hosted experience that permits iframe embedding | The experience launches in a sandbox. If neither metadata nor page title is readable, the launch control uses the hostname. |
| Tester refreshes the launcher after adding previews | In the same browser profile and launcher origin with storage enabled, the previews remain available at home and open only when selected. A URL saved by the earlier single-preview prototype is also restored. |
| Tester removes one of several previews, then refreshes | The selected preview is absent. The other previews, registered entries and JSON catalogue are unchanged. |
| Tester adds a preview on a hosted launcher | The test tile appears in that browser profile for the launcher’s origin and survives refresh. A fresh profile sees only the published catalogue. |
| App with no integration code | The active theme can offer page and fullscreen. Browser Back leaves page without restarting the experience. |
| Theme and experience advertise different support | Theme controls follow theme and browser availability. Experience controls also follow the experience declaration. |
| Launch with an available non-fullscreen layout | Start in `page` when the active theme supports it, with `theme` as the fallback |
| Theme button changes mode | Core validates it; theme and experience receive the same effective state |
| Experience requests a mode outside the intersection | Error reported; effective mode preserved |
| Theme supplies no non-fullscreen layout | Launch blocked with French feedback and a compatible-theme option where available |
| Close while sound is playing | Iframe is removed and its document playback stops |
| Player activates “Fermer l’expérience” or experience sends a valid exit request | Same immediate cleanup and return home, without a confirmation dialog or waiting for a save handshake |
| Experience is reopened after exit | Fresh iframe; progress resumes only from data saved and restored by the experience itself |
| Immersive request after exit button is ready | Bar hides and content resizes |
| App requests show or exit | Bar returns or home opens as requested |
| Next application opens after immersive use | Navigation starts visible |
| Experience is stuck with navigation hidden | Refreshing the launcher, or closing and relaunching the installed PWA, returns home without reopening the experience; no extra recovery control is required |
| Experience is known to be unstable | It is kept out of the launchable catalogue until fixed |
| Message from another window, origin or old session | Ignored |
| Experience enters `page` | The existing iframe fills the client viewport. Available “Encadré” and “Plein écran” icons switch the layout without reloading the iframe. The × button appears by default and closes the experience. |
| Experience hides or shows the page close button | A valid request changes only the close button’s visibility. A new iframe document restores the default. |
| Experience hides or shows the page display controls | A valid request changes only the page display controls’ visibility. A new iframe document restores the default. |
| Nemo switches between framed and page layouts | The active theme provides the display controls in the framed layout. Nemo provides the controls and close button in page mode, using the [page display](api.md#page-display-controls) and [page close](api.md#page-close-button) commands. |
| Experience requests `theme` from `page` | Active theme layout and navigation preference are restored without restarting the application |
| Experience sends a valid exit from `page` | Iframe is removed and the launcher restores home and focus |
| Fullscreen request lacks user activation | Current layout is retained and `pending` is reported. Launcher activation is offered only in `theme`. |
| Newer valid request arrives from either caller while fullscreen is pending | The old activation control is removed, the superseded outcome is reported and the newer request is processed |
| Invalid request arrives while fullscreen is pending | The existing request, its activation control and the effective mode are preserved |
| Native fullscreen entry completes after cancellation, supersession or session end | The core reconciles browser state with the current session and reports the effective mode according to the [arbitration rules](api.md#fullscreen-request-arbitration) |
| Native fullscreen unsupported or rejected | The theme’s `page` layout, otherwise `theme`, remains usable and a fallback notification is sent |
| Experience enters native fullscreen | Only the existing iframe fills the fullscreen client area |
| User exits native fullscreen through the browser | Prior non-fullscreen layout restored and state notification sent |
| Any display transition, including fullscreen entry, failure or exit | Existing iframe document, application state and theme navigation preference are preserved |
| Player is on the home screen | Launcher fullscreen control is absent |
| Player selects “Installer” on a phone | The browser's install prompt opens when available. Otherwise the launcher shows instructions for the phone's operating system. An installed standalone window hides the control. |
| Experience exits after requesting fullscreen | Home opens immediately. Pending activation is cleared and fullscreen entered for the experience is ended, including late native entry |
| Optional metadata is missing, invalid, unsupported or blocked by CORS | Registered experience remains launchable with baseline defaults; other experiences remain usable |
| Icon override is absent or unavailable | Try page icon links, then origin `/favicon.ico`, then the launcher fallback icon |
| Player selects “Feed” | All experiences appear in catalogue order as vertically stacked portrait cards with titles. With two or more cards, scrolling down past the last card wraps to the first, and scrolling up past the first wraps to the last. After a touch swipe, mouse wheel scroll or mouse drag, a card snaps to the vertical center of the feed’s scroll area. Tap, click or keyboard activation launches the selected experience. Dragging a card scrolls without launching it. |
| Player uses the Feed title bar | The theme selector and edit button are hidden until the pointer enters the title bar. On touch screens, tap the title bar to reveal them, then tap it again or tap outside to hide them. Keyboard users can focus and activate the title to reach both controls. |
| Player likes a feed card, reloads, then removes the like | The heart and count survive reload. Selecting the heart again clears it and restores the original count. Both buttons work independently of the launch control. |
| Player shares a feed card | The count increases after sharing or copying. Opening the link in a browser with a different saved theme displays the target in the feed and waits for the player to launch it. |
| Feed preview artwork is missing or fails to load | Use the [metadata and artwork fallback rules](experience-integration.md#optional-level-1-metadata-without-messaging). The card remains launchable. |
| No title override is supplied | Use the readable HTML page title, otherwise the ID as a fallback label |
| Cross-origin HTML discovery is blocked by CORS | Launch remains usable; readable JSON overrides or ID/root-favicon fallbacks provide presentation |
| Entry URL redirects to a readable page on its own origin | Discover the final page title and look for metadata beside that page. For a directory redirect blocked by CORS, try the trailing-slash URL directly. |
| Optional metadata supplies a title or icon | Valid values override page-derived presentation without changing catalogue ID or launch URL |
| Published folder URL is registered without metadata or messaging | URL opens directly in the iframe using the [initial display rules](api.md#supported-modes-and-launcher-mediation) |
| Experience launch starts in `theme` | Non-blocking “Chargement…” shown with the close control available |
| Active experience sends a valid `experience.ready` | Loading indicator clears |
| No ready signal arrives | Indicator clears after a short delay without declaring success or failure; iframe remains running |
| Loading failure is identified | French error feedback offers “Réessayer” for a fresh launch attempt and “Accueil” |
| Embedded page is blocked or never becomes ready | Loading feedback does not block the close control when available. Iframe load alone does not prove success. |
| Team deploys an update | Available on a later launch after normal cache revalidation; no live interruption |
| Mobile keyboard or orientation changes | Controls and exit remain reachable |
| Desktop viewport is short or narrow | Launcher remains usable; active theme adapts |
| Viewport changes during an experience | Same theme and iframe remain active; responsive layout adapts without restarting the experience |
| Theme switch requested during play | Current experience continues in the same theme; switch applies only after returning home |
| No saved choice, or manual selection disabled | Configured automatic selection applies when enabled; otherwise use the default theme |
| Player returns with a valid saved choice and manual selection allowed | Remembered theme takes precedence over automatic selection |
| Player selects “Défaut” in the theme menu | Saved preference is cleared and configured selection resumes, with any theme change deferred until home |
| Preference storage unavailable or saved theme no longer available | Launcher remains usable through configured selection: automatic when enabled, otherwise default |
| App is opened directly | Standalone interface still works |

Test representative iOS Safari, Android Chrome and desktop browsers, in browser mode and installed mode where supported. Include at least one local app and one genuinely cross-origin app. Test iframe errors explicitly: a load event alone is not reliable evidence that an application successfully rendered. Apps without a ready signal need non-blocking loading feedback and an accessible way home.

## First local prototype

Use one trusted local test experience with no launcher-specific code or metadata, and two simple responsive test themes. The themes follow the [core–theme boundary](architecture.md#theme-boundaries) and both support the baseline `theme` display mode.

1. Open the experience from home with the × close control visible.
2. Resize the viewport and verify that the current theme adapts while the iframe and its running state are preserved.
3. Select “Fermer l’expérience” and verify that home opens immediately and the iframe is removed.
4. Switch themes on the home screen and repeat the same launch and exit flow.

The first prototype is local. Messaging, native fullscreen, cross-origin integration and the production framework choice can be addressed later.

## Remaining design choices

The [open questions](open-questions.md) track choices for later integration and production, including the stack, deployment, production themes, viewport selection and iframe trust policy. Real hardware features, offline experiences, shared data and save-before-close require additional contracts if introduced.

## Related contracts

- [Architecture](architecture.md)
- [API](api.md)
- [Experience integration](experience-integration.md)
- [Theme development](theme-development.md)
- [Technical references](references.md)
