const displayFeedback = {
  "user-activation-required": "Validez le passage en plein écran.",
  unsupported: "Le plein écran est indisponible.",
  denied: "Le navigateur a refusé le changement d’affichage.",
  cancelled: "Passage en plein écran annulé.",
  "mode-not-supported": "Cet affichage est indisponible pour cette expérience."
};

const pencilIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path d="M15 5l4 4M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19z"/>
</svg>`;

const trashIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6"/>
</svg>`;

export function mountTheme(root, homeMarkup, actions, selection) {
  const { launch, exit, requestDisplayMode, activateFullscreen, cancelFullscreen, selectTheme, removePreview } = actions;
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
  const preview = selection.previewEnabled ? mountPreview(status, list, actions) : null;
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
    showPreviewStatus: preview?.showStatus,
    focusThemeChoice: () => themeChoice.focus(),
    renderCatalogue(apps) {
      const visibleIds = new Set(apps.map((app) => app.id));
      for (const [id, button] of launchButtons) {
        if (visibleIds.has(id)) continue;
        button.parentElement.remove();
        launchButtons.delete(id);
      }

      let nextItem = list.firstElementChild;
      for (const app of apps) {
        const { id, title, displayModes, url } = app;
        let button = launchButtons.get(id);
        if (!button) {
          const item = document.createElement("li");
          button = document.createElement("button");
          button.type = "button";
          button.className = "launcher-app";
          button.addEventListener("click", () => launch(id));
          item.append(button);
          launchButtons.set(id, button);

          if (preview && app.preview) {
            item.classList.add("launcher-preview-tile");
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "launcher-icon-button launcher-preview-remove";
            removeButton.innerHTML = trashIcon;
            removeButton.addEventListener("click", () => {
              const next = item.nextElementSibling?.querySelector(".launcher-preview-remove") ??
                item.previousElementSibling?.querySelector(".launcher-preview-remove");
              removePreview(id);
              (next ?? preview.toggle).focus();
            });
            item.append(removeButton);
          }
        }
        if (button.textContent !== title) button.textContent = title;
        button.disabled = !displayModes;
        const item = button.parentElement;
        if (app.preview && preview) {
          const removeButton = item.lastElementChild;
          removeButton.setAttribute("aria-label", `Retirer « ${title} » (${url.href})`);
          removeButton.title = `Retirer « ${title} »`;
        }
        if (item !== nextItem) list.insertBefore(item, nextItem);
        nextItem = item.nextElementSibling;
      }
    },
    showCatalogueStatus(message) {
      if (status.textContent !== message) status.textContent = message;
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

function mountPreview(status, list, { addPreview }) {
  status.insertAdjacentHTML("afterend", `
    <section class="launcher-preview" aria-label="Expériences de test">
      <button type="button" class="launcher-icon-button launcher-preview-toggle"
        aria-controls="launcher-preview-panel" aria-expanded="false"
        aria-label="Tester une expérience" title="Tester une expérience">${pencilIcon}</button>
      <div id="launcher-preview-panel" hidden>
        <form>
          <label for="launcher-preview-url">Adresse de l’expérience</label>
          <input id="launcher-preview-url" type="text" inputmode="url" autocomplete="url"
            autocapitalize="none" spellcheck="false" placeholder="https://exemple.org/experience/" required>
          <button type="submit">Ajouter</button>
        </form>
        <p class="launcher-preview-status" role="status"></p>
      </div>
    </section>
  `);
  const section = status.nextElementSibling;
  const toggle = section.querySelector(".launcher-preview-toggle");
  const panel = section.querySelector("#launcher-preview-panel");
  const form = section.querySelector("form");
  const input = section.querySelector("input");
  const feedback = section.querySelector(".launcher-preview-status");

  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
    list.classList.toggle("is-editing", !panel.hidden);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (addPreview(input.value)) form.reset();
    input.focus();
  });

  return {
    toggle,
    showStatus(message) {
      if (feedback.textContent !== message) feedback.textContent = message;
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
