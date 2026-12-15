const displayFeedback = {
  "user-activation-required": "Validez le passage en plein écran.",
  unsupported: "Le plein écran est indisponible.",
  denied: "Le navigateur a refusé le changement d’affichage.",
  cancelled: "Passage en plein écran annulé.",
  "mode-not-supported": "Cet affichage est indisponible pour cette expérience."
};

export function icon(path) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path d="${path}"/>
  </svg>`;
}

const pencilIcon = icon("M15 5l4 4M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19z");
const trashIcon = icon("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6");
const closeIcon = icon("M7 7l10 10M17 7L7 17");
const framedIcon = icon("M3 4h18v16H3zM7 8h10v8H7z");
const pageIcon = icon("M3 4h18v16H3zM3 8h18");
const fullscreenIcon = icon("M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6");
const cancelIcon = icon("M9 5l-5 5 5 5m-5-5h10a5 5 0 0 1 0 10h-3");
const installIcon = icon("M8 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2m-4 0v11m-4-4 4 4 4-4m-5 8h2");
const installLabel = "Ajouter à l’écran d’accueil";
const closeLabel = "Fermer l’expérience";
const displayControls = [
  { mode: "theme", label: "Encadré", glyph: framedIcon },
  { mode: "page", label: "Page entière", glyph: pageIcon },
  { mode: "fullscreen", label: "Plein écran", glyph: fullscreenIcon }
];

function displayButtonsFor(layout) {
  return displayControls.filter(({ mode }) => layout !== "page" || mode !== "page")
    .map(({ mode, label, glyph }) => `
      <button type="button" class="launcher-icon-button" data-mode="${mode}"
        aria-label="${label}" title="${label}">${glyph}</button>
    `).join("");
}

function renderAppIcon(button, { iconUrls }) {
  const image = loadArtwork(iconUrls, () => button.classList.add("has-app-icon"));
  image.className = "launcher-app-icon";
  button.prepend(image);
}

export function loadArtwork(urls, onLoad) {
  const image = document.createElement("img");
  image.alt = "";
  image.hidden = true;
  image.draggable = false;
  image.referrerPolicy = "no-referrer";

  let next = 0;
  function tryNextImage() {
    if (next < urls.length) image.src = urls[next++];
    else image.removeAttribute("src");
  }

  image.addEventListener("error", tryNextImage);
  image.addEventListener("load", () => {
    image.hidden = false;
    onLoad(urls[next - 1]);
  });
  tryNextImage();
  return image;
}

export function mountTheme(root, homeMarkup, actions, selection, renderArtwork = renderAppIcon, renderCardActions) {
  const { launch, exit, requestDisplayMode, activateFullscreen, cancelFullscreen, selectTheme, removePreview } = actions;
  root.innerHTML = `
    ${homeMarkup}
    <dialog class="launcher-install-help" aria-labelledby="launcher-install-title" aria-describedby="launcher-install-steps">
      <h2 id="launcher-install-title">${installLabel}</h2>
      <p id="launcher-install-steps"></p>
      <form method="dialog"><button type="submit" autofocus>Fermer</button></form>
    </dialog>
    <div class="launcher-play" hidden>
      <nav class="launcher-navigation" aria-label="Navigation de l’expérience">
        <div class="launcher-controls">
          <div class="launcher-experience-info">
            <span class="launcher-title"></span>
            <span class="launcher-loading" role="status"></span>
          </div>
          <div class="launcher-theme-actions">
            <div class="launcher-display" role="group" aria-label="Affichage du lanceur" hidden>
              ${displayButtonsFor("theme")}
            </div>
            <button type="button" class="launcher-icon-button launcher-close launcher-theme-close"
              aria-label="${closeLabel}" title="${closeLabel}">${closeIcon}</button>
          </div>
        </div>
        <div class="launcher-activation" hidden>
          <button type="button" class="launcher-icon-button launcher-activate"
            aria-label="Activer le plein écran" title="Activer le plein écran">${fullscreenIcon}</button>
          <button type="button" class="launcher-icon-button launcher-cancel"
            aria-label="Annuler le passage en plein écran" title="Annuler le passage en plein écran">${cancelIcon}</button>
        </div>
        <span class="launcher-display-status" role="status"></span>
      </nav>
      <div class="launcher-page-controls" role="group" aria-label="Commandes de la page entière" hidden>
        <div class="launcher-page-display">
          ${displayButtonsFor("page")}
        </div>
        <button type="button" class="launcher-icon-button launcher-close launcher-page-close"
          aria-label="${closeLabel}" title="${closeLabel}" hidden>${closeIcon}</button>
      </div>
      <main class="launcher-experience"></main>
    </div>
  `;

  const home = root.querySelector(".launcher-home");
  const list = root.querySelector(".launcher-list");
  const status = root.querySelector(".launcher-status");
  const preview = mountPreview(status, list, actions);
  const play = root.querySelector(".launcher-play");
  const navigation = root.querySelector(".launcher-navigation");
  const controls = root.querySelector(".launcher-controls");
  const pageControls = root.querySelector(".launcher-page-controls");
  const pageDisplay = root.querySelector(".launcher-page-display");
  const experienceMount = root.querySelector(".launcher-experience");
  const themeCloseButton = play.querySelector(".launcher-theme-close");
  const pageCloseButton = play.querySelector(".launcher-page-close");
  const title = root.querySelector(".launcher-title");
  const loading = root.querySelector(".launcher-loading");
  const display = root.querySelector(".launcher-display");
  const displayButtons = play.querySelectorAll("button[data-mode]");
  const displayStatus = root.querySelector(".launcher-display-status");
  const activation = root.querySelector(".launcher-activation");
  const activateButton = root.querySelector(".launcher-activate");
  const launchButtons = new Map();
  const themeChoice = root.querySelector(".launcher-theme-choice");
  const installButton = root.querySelector(".launcher-install");
  const installHelp = root.querySelector(".launcher-install-help");
  for (const { id, label } of selection.themes) {
    themeChoice.add(new Option(label, id));
  }
  themeChoice.value = selection.preferredId;
  themeChoice.addEventListener("change", () => selectTheme(themeChoice.value || null));
  installButton.addEventListener("click", async () => {
    const instructions = await actions.requestInstall();
    if (!instructions || !installHelp.isConnected || home.hidden || installHelp.open) return;
    installHelp.querySelector("p").textContent = instructions;
    installHelp.showModal();
  });
  themeCloseButton.addEventListener("click", exit);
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

  function focusPageControls() {
    const modeButton = pageDisplay.hidden ? null : pageDisplay.querySelector("button:not([hidden])");
    const closeButton = pageCloseButton.hidden ? null : pageCloseButton;
    (modeButton ?? closeButton ?? experienceMount.querySelector("iframe"))?.focus();
  }

  function updateNavigation() {
    const focusWasInNavigation = navigation.contains(document.activeElement);
    const focusWasInPageControls = pageControls.contains(document.activeElement);
    const framed = play.dataset.displayMode === "theme";
    const focusWasInControls = controls.contains(document.activeElement);
    const focusWasInActivation = activation.contains(document.activeElement);
    const wasWaiting = !activation.hidden;

    controls.hidden = !navigationVisible;
    activation.hidden = !framed || !activationPending;
    navigation.hidden = !framed || (controls.hidden && activation.hidden);
    pageControls.hidden = play.dataset.displayMode !== "page";

    if (!wasWaiting && !activation.hidden) {
      activateButton.focus();
    } else if ((navigation.hidden && focusWasInNavigation) ||
        (pageControls.hidden && focusWasInPageControls) ||
        (controls.hidden && focusWasInControls) || (activation.hidden && focusWasInActivation)) {
      if (!navigation.hidden && !controls.hidden) themeCloseButton.focus();
      else if (!pageControls.hidden) focusPageControls();
      else experienceMount.querySelector("iframe")?.focus();
    }
  }

  return {
    experienceMount,
    showPreviewStatus: preview.showStatus,
    focusThemeChoice: () => themeChoice.focus(),
    setInstallAvailability(available) {
      const hadFocus = document.activeElement === installButton || installHelp.open;
      installButton.hidden = !available;
      if (!available && installHelp.open) installHelp.close();
      if (!available && hadFocus) themeChoice.focus();
    },
    revealApp(id) {
      const button = launchButtons.get(id);
      button?.parentElement.scrollIntoView({ block: "start" });
      button?.focus({ preventScroll: true });
    },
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
          const label = document.createElement("span");
          label.className = "launcher-app-title";
          button.append(label);
          item.append(button);
          launchButtons.set(id, button);
          renderCardActions?.(item, app);

          if (app.preview) {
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
        const label = button.querySelector(".launcher-app-title");
        if (label.textContent !== title) label.textContent = title;
        if (app.iconUrls && button.childElementCount === 1) renderArtwork(button, app);
        button.disabled = !displayModes;
        const item = button.parentElement;
        if (app.preview) {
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
      else themeCloseButton.focus();
    },
    updateDisplay({ payload, availability, waitingForActivation }) {
      play.dataset.displayMode = payload.mode;
      activationPending = waitingForActivation;
      display.hidden = availability.themeModes.length < 2;
      for (const button of displayButtons) {
        const mode = button.dataset.mode;
        if (pageDisplay.contains(button)) {
          button.hidden = !availability.availableModes.includes(mode);
          continue;
        }
        button.hidden = !availability.themeModes.includes(mode);
        button.disabled = !availability.availableModes.includes(mode);
        const label = button.getAttribute("aria-label");
        const hint = displayFeedback[availability.unavailableReasons[mode]];
        button.title = hint ? `${label} · ${hint}` : label;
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
      if (!visible && hadFocus) focusPageControls();
    },
    setPageDisplayVisible(visible) {
      const hadFocus = pageDisplay.contains(document.activeElement);
      pageDisplay.hidden = !visible;
      if (!visible && hadFocus) focusPageControls();
    },
    setLoading,
    showHome(id) {
      setLoading(false);
      navigationVisible = true;
      activationPending = false;
      activation.hidden = true;
      pageCloseButton.hidden = true;
      pageDisplay.hidden = false;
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
    <button type="button" class="launcher-install" hidden
      aria-label="Installer sur l’écran d’accueil" title="${installLabel}">${installIcon} Installer</button>
  </div>
`;
