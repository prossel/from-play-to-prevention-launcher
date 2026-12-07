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
let sessionId = null;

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
    const { commonModes, availableModes } = message.payload;
    display.hidden = commonModes.length < 2;
    for (const button of buttons) {
      button.hidden = !commonModes.includes(button.dataset.mode);
      button.disabled = !availableModes.includes(button.dataset.mode);
      button.title = button.disabled ? "Cet affichage est indisponible." : "";
    }
  } else if (message.type === "launcher.display.changed") {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === message.payload.mode));
    }
  }
});

for (const button of buttons) {
  button.addEventListener("click", () => {
    if (!sessionId) return;
    window.parent.postMessage({
      channel,
      protocolVersion: 1,
      sessionId,
      type: "launcher.display.request",
      requestId: crypto.randomUUID(),
      payload: { mode: button.dataset.mode }
    }, launcherOrigin);
  });
}
