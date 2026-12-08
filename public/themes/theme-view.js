const displayFeedback = {
  "user-activation-required": "Validez le passage en plein écran.",
  unsupported: "Le plein écran est indisponible.",
  denied: "Le navigateur a refusé le changement d’affichage.",
  cancelled: "Passage en plein écran annulé.",
  "mode-not-supported": "Cet affichage est indisponible pour cette expérience."
};

export function mountTheme(root, homeMarkup, actions, selection) {
  const { launch, exit, requestDisplayMode, activateFullscreen, cancelFullscreen, selectTheme } = actions;
  root.innerHTML = `
    ${homeMarkup}
    <div class="launcher-play" hidden>
      <nav class="launcher-navigation" aria-label="Navigation de l’expérience">
        <div class="launcher-controls">
          <button type="button" class="launcher-exit">Accueil</button>
          <span class="launcher-title"></span>
          <span class="launcher-loading" role="status"></span>
          <div class="launcher-display" role="group" aria-label="Affichage du lanceur" hidden>
            <button type="button" data-mode="theme">Encadré</button>
            <button type="button" data-mode="page">Page entière</button>
            <button type="button" data-mode="fullscreen">Plein écran</button>
          </div>
        </div>
        <div class="launcher-activation" hidden>
          <button type="button" class="launcher-activate">Activer le plein écran</button>
          <button type="button" class="launcher-cancel">Annuler</button>
        </div>
        <span class="launcher-display-status" role="status"></span>
      </nav>
      <button type="button" class="launcher-page-close" aria-label="Fermer l’expérience" hidden>
        <span aria-hidden="true">×</span>
      </button>
      <main class="launcher-experience"></main>
    </div>
  `;

  const home = root.querySelector(".launcher-home");
  const list = root.querySelector(".launcher-list");
  const status = root.querySelector(".launcher-status");
  const play = root.querySelector(".launcher-play");
  const navigation = root.querySelector(".launcher-navigation");
  const controls = root.querySelector(".launcher-controls");
  const experienceMount = root.querySelector(".launcher-experience");
  const homeButton = play.querySelector(".launcher-exit");
  const pageCloseButton = play.querySelector(".launcher-page-close");
  const title = root.querySelector(".launcher-title");
  const loading = root.querySelector(".launcher-loading");
  const display = root.querySelector(".launcher-display");
  const displayButtons = [...display.querySelectorAll("button")];
  const displayStatus = root.querySelector(".launcher-display-status");
  const activation = root.querySelector(".launcher-activation");
  const activateButton = root.querySelector(".launcher-activate");
  const launchButtons = new Map();
  const themeChoice = root.querySelector(".launcher-theme-choice");
  for (const { id, label } of selection.themes) {
    themeChoice.add(new Option(label, id));
  }
  themeChoice.value = selection.preferredId;
  themeChoice.addEventListener("change", () => selectTheme(themeChoice.value || null));
  homeButton.addEventListener("click", exit);
  pageCloseButton.addEventListener("click", exit);
  activateButton.addEventListener("click", activateFullscreen);
  root.querySelector(".launcher-cancel").addEventListener("click", cancelFullscreen);
  for (const button of displayButtons) {
    button.addEventListener("click", () => requestDisplayMode(button.dataset.mode));
  }

  function setLoading(value) {
    loading.textContent = value ? "Chargement…" : "";
  }

  let navigationVisible = true;
  let activationPending = false;

  function updateNavigation() {
    const focusWasInNavigation = navigation.contains(document.activeElement);
    const framed = play.dataset.displayMode === "theme";
    const focusWasInControls = controls.contains(document.activeElement);
    const focusWasInActivation = activation.contains(document.activeElement);
    const wasWaiting = !activation.hidden;

    controls.hidden = !navigationVisible;
    activation.hidden = !framed || !activationPending;
    navigation.hidden = !framed || (controls.hidden && activation.hidden);

    if (!wasWaiting && !activation.hidden) {
      activateButton.focus();
    } else if ((navigation.hidden && focusWasInNavigation) ||
        (controls.hidden && focusWasInControls) || (activation.hidden && focusWasInActivation)) {
      if (!navigation.hidden && !controls.hidden) homeButton.focus();
      else experienceMount.querySelector("iframe")?.focus();
    }
  }

  return {
    experienceMount,
    focusThemeChoice: () => themeChoice.focus(),
    renderCatalogue(apps) {
      for (const app of apps) {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "launcher-app";
        button.textContent = app.title;
        button.addEventListener("click", () => launch(app.id));
        item.append(button);
        list.append(item);
        launchButtons.set(app.id, button);
      }
      status.textContent = launchButtons.size ? "" : "Aucune expérience disponible.";
    },
    showCatalogueStatus(message) {
      status.textContent = message;
    },
    showExperience(state) {
      title.textContent = state.title;
      home.hidden = true;
      play.hidden = false;
      play.dataset.displayMode = state.mode;
      updateNavigation();
      setLoading(true);
      if (navigation.hidden) experienceMount.querySelector("iframe")?.focus();
      else homeButton.focus();
    },
    updateDisplay({ payload, availability, waitingForActivation }) {
      play.dataset.displayMode = payload.mode;
      activationPending = waitingForActivation;
      display.hidden = availability.themeModes.length < 2;
      for (const button of displayButtons) {
        const mode = button.dataset.mode;
        button.hidden = !availability.themeModes.includes(mode);
        button.disabled = !availability.availableModes.includes(mode);
        const pageExitHint = mode === "page" && !availability.commonModes.includes("page")
          ? "Utilisez le bouton Retour du navigateur pour quitter la page entière."
          : "";
        button.title = displayFeedback[availability.unavailableReasons[mode]] ?? pageExitHint;
        button.setAttribute("aria-pressed", String(mode === payload.mode));
      }
      displayStatus.textContent = displayFeedback[payload.reason] ?? "";
      updateNavigation();
    },
    setNavigationVisible(visible) {
      navigationVisible = visible;
      updateNavigation();
    },
    setPageCloseVisible(visible) {
      const hadFocus = document.activeElement === pageCloseButton;
      pageCloseButton.hidden = !visible;
      if (!visible && hadFocus) experienceMount.querySelector("iframe")?.focus();
    },
    setLoading,
    showHome(id) {
      setLoading(false);
      navigationVisible = true;
      activationPending = false;
      activation.hidden = true;
      pageCloseButton.hidden = true;
      displayStatus.textContent = "";
      play.hidden = true;
      home.hidden = false;
      status.textContent = "";
      launchButtons.get(id)?.focus();
    }
  };
}

export const themePicker = `
  <div class="launcher-theme-picker">
    <label>Thème
      <select class="launcher-theme-choice">
        <option value="">Défaut</option>
      </select>
    </label>
  </div>
`;
