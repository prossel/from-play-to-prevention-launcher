export const displayModes = ["theme", "page", "fullscreen"];

export function createDisplayController(root, report) {
  let active = null;
  let fullscreenOwner = null;
  let changingFullscreen = false;
  const isFullscreen = () => document.fullscreenElement === root;

  function availability(state) {
    const { experienceModes, themeModes, commonModes } = state;
    const unavailableReasons = {};
    if (themeModes.includes("fullscreen")) {
      if (typeof root.requestFullscreen !== "function") {
        unavailableReasons.fullscreen = "unsupported";
      } else if (!document.fullscreenEnabled) {
        unavailableReasons.fullscreen = "denied";
      }
    }
    const availableModes = themeModes.filter((mode) => !unavailableReasons[mode]);
    return { experienceModes, themeModes, commonModes, availableModes, unavailableReasons };
  }

  function publish(status, reason = null, request = active?.request) {
    if (!active) return;
    const payload = {
      requestedMode: request?.mode ?? active.lastRequestedMode,
      mode: isFullscreen() ? "fullscreen" : active.layout,
      source: request?.source ?? "launcher",
      status,
      reason
    };
    active.lastReportedMode = payload.mode;
    report({
      requestId: request?.id ?? null,
      payload,
      availability: availability(active),
      waitingForActivation: active.request?.waitingForActivation === true
    });
  }

  function finish(status, reason = null) {
    const request = active.request;
    active.request = null;
    publish(status, reason, request);
  }

  function fallback(reason) {
    active.layout = active.themeModes.includes("page") ? "page" : "theme";
    finish("fallback", reason);
  }

  function advance(hasActivation = false) {
    if (changingFullscreen) return;
    if (isFullscreen() && (!active || fullscreenOwner !== active)) {
      leaveFullscreen();
      return;
    }

    const request = active?.request;
    if (!request) return;
    if (request.mode !== "fullscreen") {
      active.layout = request.mode;
      finish("applied");
      return;
    }

    const unavailable = availability(active).unavailableReasons.fullscreen;
    if (isFullscreen()) {
      finish("applied");
    } else if (unavailable) {
      fallback(unavailable);
    } else if (hasActivation) {
      enterFullscreen(active, request);
    } else if (!request.waitingForActivation) {
      request.waitingForActivation = true;
      publish("pending", "user-activation-required");
    }
  }

  // Keep one native operation in flight. Reconcile stale entry before processing a new intent.
  async function enterFullscreen(owner, request) {
    changingFullscreen = true;
    fullscreenOwner = null;
    try {
      await root.requestFullscreen();
    } catch {
      // The effective browser state determines the outcome.
    }
    changingFullscreen = false;
    if (active === owner && owner.request === request) {
      if (isFullscreen()) {
        fullscreenOwner = owner;
        finish("applied");
      } else {
        fallback("denied");
      }
    }
    advance();
  }

  async function leaveFullscreen() {
    changingFullscreen = true;
    try {
      await document.exitFullscreen();
    } catch {
      // The effective browser state determines the outcome.
    }
    changingFullscreen = false;
    if (isFullscreen()) {
      if (!active) return;
      if (active.request) finish("error", "denied");
      else publish("error", "denied", null);
      return;
    }
    fullscreenOwner = null;
    if (active?.lastReportedMode === "fullscreen" && !active.request) {
      publish("fallback", "browser-exit", { source: "browser", mode: active.lastRequestedMode });
    }
    advance();
  }

  document.addEventListener("fullscreenchange", () => {
    if (changingFullscreen || isFullscreen()) return;
    fullscreenOwner = null;
    if (active?.lastReportedMode === "fullscreen") {
      publish("fallback", "browser-exit", { source: "browser", mode: active.lastRequestedMode });
    }
  });

  return {
    start(experienceModes, themeModes) {
      const commonModes = experienceModes.filter((mode) => themeModes.includes(mode));
      const layout = displayModes.slice(0, 2).find((mode) => themeModes.includes(mode));
      if (!layout) return null;
      active = { experienceModes, themeModes, commonModes, layout, lastRequestedMode: layout };
      return layout;
    },
    snapshot() {
      publish("applied", null, null);
    },
    request(mode, source, id = null) {
      if (!active) return;
      const request = { mode, source, id };
      if (!displayModes.includes(mode)) {
        publish("error", "invalid-mode", request);
        return;
      }
      const requestableModes = source === "experience" ? active.commonModes : active.themeModes;
      if (!requestableModes.includes(mode)) {
        publish("error", "mode-not-supported", request);
        return;
      }
      if (isFullscreen() && fullscreenOwner === active && mode !== "fullscreen") {
        publish("error", "browser-exit-required", request);
        return;
      }
      if (active.request) finish("fallback", "superseded");
      active.lastRequestedMode = mode;
      active.request = request;
      advance(navigator.userActivation?.isActive ?? (source === "theme"));
    },
    activate() {
      if (!active?.request?.waitingForActivation) return;
      advance(true);
    },
    cancel() {
      if (active?.request?.waitingForActivation) finish("fallback", "cancelled");
    },
    reload() {
      if (active) active.request = null;
      advance();
    },
    end() {
      active = null;
      advance();
    }
  };
}
