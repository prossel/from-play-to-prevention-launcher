# Launcher API

Product requirements, including initial layout, fullscreen fallback and restoration, are confirmed in [decisions.md](decisions.md). The local prototype exercises the display messages with the same-origin Nemo experience. It sends initialization and initial display state on each iframe load. Production envelope details, schema defaults and handshake acknowledgement remain open.

## Optional immersive mode

Here, **immersive means all of the launcher's experience area**. It does not mean browser or operating-system fullscreen.

An experience may request that launcher navigation be hidden in `theme` mode only after its own French exit control is rendered, enabled and usable. That control must remain reachable, including in menus and end screens. Returning to `theme` restores the current navigation preference. The [page close button](#page-close-button) has its own visibility preference.

The agreed commands are:

| Message type | Direction | Effect |
| --- | --- | --- |
| `launcher.navigation.hide` | Experience → launcher | Hide the navigation bar and expand the iframe |
| `launcher.navigation.show` | Experience → launcher | Restore the navigation bar |
| `experience.exit` | Experience → launcher | Remove the iframe and return home |
| `experience.ready` | Experience → launcher | Optional signal that application loading is complete; clears the launcher loading indicator |
| `experience.completed` | Experience → launcher | Optional completion signal; does not automatically exit |

Repeated hide/show requests should be harmless. A valid exit request uses the same immediate cleanup path as the launcher's × (“Fermer l’expérience”) button in theme mode: remove the iframe and return home without a confirmation dialog or save-before-close handshake. Do not wait for application saving before closing. See [leaving is not pausing](specification.md#leaving-is-not-pausing) for progress responsibilities. No permission prompt or metadata declaration is needed for these commands.

`experience.ready` is optional application readiness, not a mandatory protocol acknowledgement. It clears the loading indicator only when it passes normal active-session validation. Without it, the launcher dismisses the indicator after a short delay without asserting success or failure; see [loading feedback and failures](specification.md#loading-feedback-and-failures). Experiences without messaging still run. This does not resolve the separate handshake acknowledgement and retry design.

If an experience becomes stuck after hiding its launcher exit, the player can refresh the launcher page or close and relaunch the installed PWA to return home. Restarting does not automatically reopen the experience or restore its in-memory state.

### Flexible experience display API

No phone frame or other decorative container is mandatory on desktop. An experience or a theme control can request one of three modes, subject to negotiated support.

| Mode | Meaning |
| --- | --- |
| `theme` | Use the active theme's default experience layout. It may be a phone, window, panel, or already the full client area. |
| `page` | Fill the entire client viewport with the iframe. Overlay available [page display controls](#page-display-controls) and the [page close button](#page-close-button) by default. Browser chrome remains. |
| `fullscreen` | Enter native browser fullscreen with the iframe filling the entire fullscreen client area. All launcher UI is hidden. The browser provides the fullscreen exit control. |

### Page close button

Page mode shows a launcher-owned × button over the iframe with the accessible label “Fermer l’expérience”. It uses the same exit action as the theme navigation’s close button and leaves the iframe at full size until exit. The button is specific to `page`. In `fullscreen`, the browser handles leaving fullscreen.

| Message type | Direction | Effect |
| --- | --- | --- |
| `launcher.pageClose.hide` | Experience → launcher | Hide the page close button after an equivalent French control is visible, enabled and usable inside the experience |
| `launcher.pageClose.show` | Experience → launcher | Restore the page close button before disabling or removing the experience’s own close control while in page mode |

Use the [standard session envelope](#message-envelope) without a payload. Keep the experience’s own control reachable while the launcher button is hidden and send `experience.exit` when the player selects it. No metadata field is required. The launcher resets the preference on each iframe document load. A hide/show request affects only the close button. The page display controls and theme navigation preference are independent.

For basic experiences, the local prototype also supports [browser Back](specification.md#new-tabs-and-browser-back) to restore the framed layout and preserve the experience.

### Page display controls

The launcher overlays controls for switching to the theme layout or native fullscreen when available. An experience can replace these controls in `page` once its equivalent French controls for the available modes are visible, enabled and usable.

| Message type | Direction | Effect |
| --- | --- | --- |
| `launcher.pageDisplay.hide` | Experience → launcher | Hide the launcher’s page display controls after the experience’s replacements are ready |
| `launcher.pageDisplay.show` | Experience → launcher | Restore the launcher’s page display controls before disabling or removing the replacements while in page mode |

Use the [standard session envelope](#message-envelope) without a payload. The launcher resets the preference on each iframe document load. The setting applies only to launcher display controls in `page`. Page close, theme navigation and display-mode negotiation have their own rules.

### Supported modes and launcher mediation

Each trusted theme declares `displayModes` in its module descriptor, for example:

```js
export default {
  id: "library",
  displayModes: ["theme", "page", "fullscreen"]
  // Other lifecycle and rendering hooks follow the theme contract.
};
```

The descriptor field is mandatory for new themes. Arrays must contain recognised, unique mode values. An experience may declare `displayModes` in optional [metadata](experience-integration.md#catalogue-and-metadata-contract) for modes it requests itself. Missing experience declarations default to `["theme"]` for experience-originated requests. Theme controls may use any mode the theme supports, including for a zero-code experience. An experience opt-out policy remains open.

The core computes:

```text
commonModes = experience.displayModes ∩ activeTheme.displayModes
availableModes = activeTheme.displayModes filtered by current browser support and policy
```

Needing user activation does not remove `fullscreen` from available modes: it changes how the request is fulfilled. A known lack of Fullscreen API support or a policy restriction makes that control unavailable. Unexpected runtime rejection still requires a reported fallback.

Launch requires a non-fullscreen layout supported by the active theme. Start in `theme` when supported, otherwise `page`. If the theme supplies neither, keep the launcher home available, show French incompatibility feedback and offer an installed theme with a usable launch layout if one exists.

Both callers use the core's display manager:

- Experience code sends `launcher.display.request` through the validated message channel.
- A trusted theme calls an injected launcher action such as `requestDisplayMode("page")`; it does not use `postMessage` to impersonate the experience.
- Theme requests validate against `themeModes`. Experience requests validate against `commonModes`. Both paths share browser and session validation and the same state transitions.
- Only the core updates effective mode, manages native fullscreen and publishes resulting state. The theme must not independently resize the host or call native fullscreen to bypass the manager.

The display manager exposes availability and state to the theme through the theme contract. Themes use `themeModes` and `availableModes` for their controls. Experiences can use `commonModes` and `availableModes` to decide which controls they can offer. Supported controls display the active mode and remain keyboard accessible.

For a theme button that requests fullscreen, invoke the core action synchronously from its click handler. The core should call the browser API within that user activation where possible, avoiding the extra activation button required by an asynchronous message path.

### Availability notifications

Add `launcher.display.available` (launcher → experience), using the same channel, protocol version and session ID. Send it when integration is established and whenever relevant availability changes. The timing of the initial notification and how integration is established remain [open](open-questions.md#display-api). Its payload contains the declarations and derived support:

```json
{
  "experienceModes": ["theme", "page", "fullscreen"],
  "themeModes": ["theme", "page", "fullscreen"],
  "commonModes": ["theme", "page", "fullscreen"],
  "availableModes": ["theme", "page"],
  "unavailableReasons": {
    "fullscreen": "unsupported"
  }
}
```

This JSON is the message payload, not the complete envelope. The theme receives the same derived data through an injected subscription, not by independently recomputing capabilities. Experiences may also adapt their own controls from this notification. No application data or capabilities from unrelated experiences should be included.

A request outside the caller’s supported modes returns `launcher.display.changed` with `status: "error"`, `reason: "mode-not-supported"` and the unchanged effective mode. This leaves any pending fullscreen request in place. A recognised but browser-unavailable fullscreen request uses the fallback below. Unknown mode strings remain `invalid-mode` errors.

| Message type | Direction | Purpose |
| --- | --- | --- |
| `launcher.display.request` | Experience → launcher | Request `theme`, `page` or `fullscreen`. |
| `launcher.display.changed` | Launcher → experience | Report the effective mode and request outcome, including pending activation, fallback and native fullscreen exit. |
| `launcher.display.available` | Launcher → experience | Announce declared, common and currently available modes. |

Use the common channel, protocol version and session ID described below. Display requests also include a unique `requestId` and a `payload.mode`:

```json
{
  "channel": "from-play-to-prevention",
  "protocolVersion": 1,
  "sessionId": "launcher-generated-value",
  "type": "launcher.display.request",
  "requestId": "display-1",
  "payload": {
    "mode": "page"
  }
}
```

The launcher replies after applying the layout, using the same request ID:

```json
{
  "channel": "from-play-to-prevention",
  "protocolVersion": 1,
  "sessionId": "launcher-generated-value",
  "type": "launcher.display.changed",
  "requestId": "display-1",
  "payload": {
    "requestedMode": "page",
    "mode": "page",
    "source": "experience",
    "status": "applied",
    "reason": null
  }
}
```

`mode` is always the effective mode, never merely a requested state. Publish changes from theme controls to the experience as well, with `requestId: null` and `source: "theme"` in the payload; use `source: "experience"` for experience requests, `"browser"` for native external transitions and `"launcher"` for other core actions. The theme receives every state update through its subscription. Supported outcome values are:

| `status` | Meaning and expected state |
| --- | --- |
| `applied` | Requested state has been applied. |
| `pending` | Fullscreen needs explicit user activation. Keep the current layout and follow the [mode-specific activation rules](#fullscreen-transitions-and-restoration). |
| `fallback` | Fullscreen is unavailable, rejected, cancelled, superseded or exited externally. Report the effective mode. |
| `error` | Invalid mode or request; preserve the current effective state. |

`reason` is `null` for success, otherwise a machine-readable English code such as `user-activation-required`, `unsupported`, `denied`, `cancelled`, `superseded`, `browser-exit` or `invalid-mode`. User-facing explanations are French. The [fullscreen request arbitration rules](#fullscreen-request-arbitration) define cancellation and supersession outcomes.

For changes initiated outside the experience request flow, such as the browser's fullscreen exit control, send a state notification with `requestId: null`. `requestedMode` records the last requested mode; `mode` and `status` explain what actually happened. Do not use this state event to report navigation visibility, which remains a separate concern.

### Fullscreen request arbitration

Validate each new display request before changing pending state. A request is valid for arbitration when it passes caller and session validation, has a valid shape and request ID where applicable, and requests a mode supported for that caller. A valid fullscreen request can still require activation or use the browser-unavailable fallback.

- A newer valid request from either caller supersedes the older fullscreen request while activation or browser entry is pending. Remove the old activation control, report `fallback` with `superseded` for the older request, and process the newer request under the normal display rules. The newer request may offer its own activation control.
- An invalid request leaves the pending fullscreen request, its activation control and the effective mode in place. Ignore messages that fail source, origin or session validation.
- Dismissing the activation control reports `fallback` with `cancelled` and keeps the current non-fullscreen layout. Ending the experience clears pending activation and invalidates its in-flight requests. Send outcomes only to the active session.
- Publish the outcome and effective state through the existing display notifications. Correlate a superseded or cancelled experience request using its own `requestId` and `requestedMode`. Notify the theme through its subscription.
- If native fullscreen entry completes after the request was invalidated, reconcile actual browser state with the active session's latest valid request. Exit fullscreen entered by the stale request if the current state should be non-fullscreen. If a new request still needs activation, keep that requirement. A late browser result never completes a newer request or reapplies a layout from an ended session. Use the browser's actual state when publishing the effective mode, including when corrective exit fails.

### Fullscreen transitions and restoration

In version 1, the launcher offers native fullscreen only for a running experience. The home screen has no launcher fullscreen control. Fullscreen entered through the browser's own controls is independent of the launcher display API.

- Start in the theme’s `theme` layout with navigation visible, otherwise its `page` layout with the applicable exit route.
- Validate source window, origin, session, request ID, message shape and allowed mode using the same safeguards as other API messages.
- Preserve the running iframe throughout all display transitions, including fullscreen entry, failure and exit: do not reload, recreate or navigate it. Notify the experience after state changes; applications must handle normal viewport resizing.
- Native fullscreen requires transient user activation. If the parent lacks it in `theme`, offer a launcher activation button such as “Activer le plein écran”, even if the regular theme navigation was hidden. Invoke `requestFullscreen()` directly from that button’s click handler.
- If activation is missing in `page`, report `pending` and keep the current page layout without adding launcher activation UI. The player can use the launcher’s regular fullscreen control when available. The experience can also offer another user-initiated request, subject to browser activation rules.
- Check browser support and policy, handle the request promise rejection, and use `fullscreenchange` plus `document.fullscreenElement` to track actual fullscreen state. Never announce `fullscreen` before native entry succeeds.
- Before requesting native fullscreen, remember the prior layout (`theme` or `page`). If the browser exits fullscreen, restore that layout and notify the active experience with `fallback` and `browser-exit`. If fullscreen was unavailable or denied on entry, use the theme’s `page` layout when supported, otherwise `theme`, and report that fallback.
- The browser handles leaving fullscreen, commonly through Escape. While fullscreen is active, a request for a supported `theme` or `page` returns `error` with reason `browser-exit-required` and preserves the current mode.
- On experience exit, cancel pending activation, restore navigation and reset display state. Remove the iframe and return home immediately. End fullscreen entered for the experience as part of cleanup, including late entry handled by the [arbitration rules](#fullscreen-request-arbitration). If browser fullscreen exit is still pending, home remains usable.
- Do not intercept the browser's native exit behaviour or automatically force fullscreen again after the user leaves it.

The launcher owns the native fullscreen element and exposes only the iframe inside it. Experience teams request fullscreen through this API. The same contract applies on mobile where supported, on desktop, across themes and to built-in applications.

## Recommended message protocol and examples

Use `window.postMessage()` for both local and external applications. The following namespaced envelope, handshake and session token are implementation recommendations to make the agreed commands reliable; they were not additional product features.

### Message envelope

```json
{
  "channel": "from-play-to-prevention",
  "protocolVersion": 1,
  "sessionId": "launcher-generated-value",
  "type": "experience.exit"
}
```

The launcher creates a new unpredictable session ID for each iframe load. It sends a `launcher.init` message after the iframe load event, addressed to the entry URL's exact origin. The experience must install its listener early during startup. Applications that delay listener registration need an agreed retry or acknowledgement mechanism; do not assume late listeners receive old messages.

### Minimal experience-side integration

```js
const CHANNEL = "from-play-to-prevention";

// Populate this with the actual launcher deployment origins.
// An origin has no path: https://organisation.github.io is an origin.
const ALLOWED_LAUNCHER_ORIGINS = new Set([
  "https://launcher.example.org"
]);

let launcherSession = null;
let experienceReady = false;
let exitControlReady = false;

function sendToLauncher(type, payload = undefined, requestId = undefined) {
  if (!launcherSession) return;
  window.parent.postMessage({
    channel: CHANNEL,
    protocolVersion: 1,
    sessionId: launcherSession.id,
    type,
    ...(payload ? { payload } : {}),
    ...(requestId ? { requestId } : {})
  }, launcherSession.origin);
}

window.addEventListener("message", (event) => {
  if (window.parent === window || event.source !== window.parent) return;
  if (!ALLOWED_LAUNCHER_ORIGINS.has(event.origin)) return;

  const message = event.data;
  if (!message || typeof message !== "object") return;
  if (message.channel !== CHANNEL || message.protocolVersion !== 1) return;
  if (message.type !== "launcher.init") return;
  if (typeof message.sessionId !== "string" || !message.sessionId) return;

  launcherSession = { id: message.sessionId, origin: event.origin };
  if (experienceReady) sendToLauncher("experience.ready");
  if (exitControlReady) sendToLauncher("launcher.navigation.hide");
});

// Optional: call when the application has finished loading.
function markExperienceReady() {
  if (experienceReady) return;
  experienceReady = true;
  sendToLauncher("experience.ready");
}

// Call only once the application's exit button is rendered and usable.
function enableImmersiveMode() {
  exitControlReady = true;
  sendToLauncher("launcher.navigation.hide");
}

// Optional: fill the client viewport.
function expandExperience() {
  sendToLauncher("launcher.display.request", { mode: "page" }, crypto.randomUUID());
}

function leaveExperience() {
  if (launcherSession) {
    sendToLauncher("experience.exit");
  } else {
    // This example assumes a standalone menu with this ID exists.
    document.getElementById("standalone-menu")?.focus();
  }
}
```

This is an integration excerpt, not a complete app. Bind `leaveExperience()` to an actual button labelled, for example, “Retour à l’accueil”. A non-immersive application does not call `enableImmersiveMode()`. An application with no messaging code still runs with launcher navigation visible.

For standalone use, provide an appropriate own menu or restart screen. Do not silently call a nonexistent parent integration. Do not trust an arbitrary query parameter as the allowed parent origin.

### Launcher-side validation

Before accepting any experience message, require all of the following:

1. `event.source === activeIframe.contentWindow`.
2. `event.origin` equals the active entry URL's expected origin.
3. Channel and protocol version match.
4. Session ID matches the current iframe load.
5. Message type is a recognised command and its payload is valid.

Use an exact target origin when sending messages; do not use `"*"`. Do not redirect the entry page to another origin without updating the integration configuration. Discard messages after exit. Restore focus to an appropriate exit control when hiding a bar that currently contains keyboard focus.
