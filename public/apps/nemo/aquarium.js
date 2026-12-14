const aquarium = document.querySelector(".aquarium");
const motionButton = document.querySelector("#motion");
let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function renderMotion() {
  aquarium.dataset.motion = paused ? "paused" : "playing";
  const label = paused ? "Relancer l’animation" : "Mettre en pause";
  motionButton.textContent = aquarium.dataset.displayMode === "page"
    ? (paused ? "Relancer" : "Pause")
    : label;
  motionButton.setAttribute("aria-label", label);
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
let availableModes = [];
let mode = null;
let pageDisplayHidden = false;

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

function renderDisplay() {
  const exitHadFocus = document.activeElement === exitButton;
  const displayHadFocus = display.contains(document.activeElement);
  const exitWasVisible = !exitButton.hidden;
  const alternatives = availableModes.filter((availableMode) => availableMode !== "page");
  const inPage = mode === "page";
  aquarium.dataset.displayMode = mode ?? "";
  renderMotion();
  display.hidden = !inPage || !alternatives.some((alternative) => commonModes.includes(alternative));
  exitButton.hidden = !inPage;

  for (const button of buttons) {
    const buttonMode = button.dataset.mode;
    button.hidden = !commonModes.includes(buttonMode);
    button.disabled = !availableModes.includes(buttonMode);
    button.title = button.disabled ? "Cet affichage est indisponible." : "";
  }

  const replacesPageDisplay = !display.hidden && alternatives.every((alternative) => commonModes.includes(alternative));
  if (replacesPageDisplay !== pageDisplayHidden) {
    pageDisplayHidden = replacesPageDisplay;
    send(pageDisplayHidden ? "launcher.pageDisplay.hide" : "launcher.pageDisplay.show");
  }
  if (exitWasVisible !== inPage) send(inPage ? "launcher.pageClose.hide" : "launcher.pageClose.show");
  if ((exitHadFocus && exitButton.hidden) || (displayHadFocus && display.hidden)) motionButton.focus();
}

window.addEventListener("message", (event) => {
  if (window.parent === window || event.source !== window.parent || event.origin !== launcherOrigin) return;
  const message = event.data;
  if (message?.channel !== channel || message.protocolVersion !== 1) return;

  if (message.type === "launcher.init" && typeof message.sessionId === "string" && message.sessionId) {
    sessionId = null;
    mode = null;
    commonModes = [];
    availableModes = [];
    renderDisplay();
    sessionId = message.sessionId;
    return;
  }
  if (!sessionId || message.sessionId !== sessionId) return;

  if (message.type === "launcher.display.available") {
    ({ availableModes, commonModes } = message.payload);
    renderDisplay();
  } else if (message.type === "launcher.display.changed") {
    const { reason } = message.payload;
    mode = message.payload.mode;
    renderDisplay();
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
