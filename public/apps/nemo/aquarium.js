const aquarium = document.querySelector(".aquarium");
const motionButton = document.querySelector("#motion");
let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function renderMotion() {
  aquarium.dataset.motion = paused ? "paused" : "playing";
  motionButton.textContent = paused ? "Relancer l’animation" : "Mettre en pause";
}

motionButton.addEventListener("click", () => {
  paused = !paused;
  renderMotion();
});
renderMotion();

const channel = "from-play-to-prevention";
const launcherOrigin = location.origin;
const display = document.querySelector("#display");
const buttons = [...display.querySelectorAll("button")];
const exitButton = document.querySelector("#exit");
const displayStatus = document.querySelector("#display-status");
let sessionId = null;
let nextRequestId = 0;
let commonModes = [];

function send(type, fields = {}) {
  if (!sessionId) return;
  window.parent.postMessage({
    channel,
    protocolVersion: 1,
    sessionId,
    type,
    ...fields
  }, launcherOrigin);
}

window.addEventListener("message", (event) => {
  if (window.parent === window || event.source !== window.parent || event.origin !== launcherOrigin) return;
  const message = event.data;
  if (message?.channel !== channel || message.protocolVersion !== 1) return;

  if (message.type === "launcher.init" && typeof message.sessionId === "string" && message.sessionId) {
    sessionId = message.sessionId;
    return;
  }
  if (!sessionId || message.sessionId !== sessionId) return;

  if (message.type === "launcher.display.available") {
    const { availableModes } = message.payload;
    commonModes = message.payload.commonModes;
    for (const button of buttons) {
      button.hidden = !commonModes.includes(button.dataset.mode);
      button.disabled = !availableModes.includes(button.dataset.mode);
      button.title = button.disabled ? "Cet affichage est indisponible." : "";
    }
  } else if (message.type === "launcher.display.changed") {
    const { mode, reason } = message.payload;
    const exitHadFocus = document.activeElement === exitButton;
    const displayHadFocus = display.contains(document.activeElement);
    const exitWasVisible = !exitButton.hidden;
    display.hidden = mode === "fullscreen" || commonModes.length < 2;
    exitButton.hidden = mode !== "page";
    if (!exitWasVisible && !exitButton.hidden) send("launcher.pageClose.hide");
    if (exitWasVisible && exitButton.hidden) send("launcher.pageClose.show");
    if ((exitHadFocus && exitButton.hidden) || (displayHadFocus && display.hidden)) {
      motionButton.focus();
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    }
    displayStatus.textContent = "";
    if (mode === "fullscreen") {
      displayStatus.textContent = "Pour quitter le plein écran, utilisez la commande du navigateur, par exemple Échap.";
    } else if (mode === "page" && reason === "user-activation-required") {
      displayStatus.textContent = "Sélectionnez « Plein écran » pour réessayer.";
    } else if (mode === "page" && ["denied", "unsupported"].includes(reason)) {
      displayStatus.textContent = "Le plein écran est indisponible.";
    }
  }
});

exitButton.addEventListener("click", () => send("experience.exit"));

for (const button of buttons) {
  button.addEventListener("click", () => {
    send("launcher.display.request", {
      requestId: String(++nextRequestId),
      payload: { mode: button.dataset.mode }
    });
  });
}
