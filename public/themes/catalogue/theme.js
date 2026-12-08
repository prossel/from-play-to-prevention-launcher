const displayFeedback = {
  "user-activation-required": "Validez le passage en plein écran.",
  unsupported: "Le plein écran est indisponible.",
  denied: "Le navigateur a refusé le changement d’affichage.",
  cancelled: "Passage en plein écran annulé.",
  "mode-not-supported": "Cet affichage est indisponible pour cette expérience."
};

export default {
  id: "catalogue",
  displayModes: ["theme", "page", "fullscreen"],

  mount(root, { launch, exit, requestDisplayMode, activateFullscreen, cancelFullscreen }) {
    root.classList.add("catalogue-theme");
    root.innerHTML = `
      <main class="catalogue-home">
        <h1>From Play to Prevention</h1>
        <h2>Expériences</h2>
        <ul class="catalogue-list" aria-label="Expériences"></ul>
        <p class="catalogue-status" role="status">Chargement…</p>
      </main>
      <div class="catalogue-play" hidden>
        <nav class="catalogue-navigation" aria-label="Navigation de l’expérience">
          <button type="button" class="catalogue-exit">Accueil</button>
          <span class="catalogue-title"></span>
          <span class="catalogue-loading" role="status"></span>
          <div class="catalogue-display" role="group" aria-label="Affichage du lanceur" hidden>
            <button type="button" data-mode="theme">Encadré</button>
            <button type="button" data-mode="page">Page entière</button>
            <button type="button" data-mode="fullscreen">Plein écran</button>
          </div>
          <div class="catalogue-activation" hidden>
            <button type="button" class="catalogue-activate">Activer le plein écran</button>
            <button type="button" class="catalogue-cancel">Annuler</button>
          </div>
          <span class="catalogue-display-status" role="status"></span>
        </nav>
        <button type="button" class="catalogue-page-close" aria-label="Fermer l’expérience" hidden>Fermer</button>
        <main class="catalogue-experience"></main>
      </div>
    `;

    const home = root.querySelector(".catalogue-home");
    const list = root.querySelector(".catalogue-list");
    const status = root.querySelector(".catalogue-status");
    const play = root.querySelector(".catalogue-play");
    const navigation = root.querySelector(".catalogue-navigation");
    const experienceMount = root.querySelector(".catalogue-experience");
    const homeButton = play.querySelector(".catalogue-exit");
    const pageCloseButton = play.querySelector(".catalogue-page-close");
    const title = root.querySelector(".catalogue-title");
    const loading = root.querySelector(".catalogue-loading");
    const display = root.querySelector(".catalogue-display");
    const displayButtons = [...display.querySelectorAll("button")];
    const displayStatus = root.querySelector(".catalogue-display-status");
    const activation = root.querySelector(".catalogue-activation");
    const activateButton = root.querySelector(".catalogue-activate");
    const launchButtons = new Map();
    homeButton.addEventListener("click", exit);
    pageCloseButton.addEventListener("click", exit);
    activateButton.addEventListener("click", activateFullscreen);
    root.querySelector(".catalogue-cancel").addEventListener("click", cancelFullscreen);
    for (const button of displayButtons) {
      button.addEventListener("click", () => requestDisplayMode(button.dataset.mode));
    }

    function setLoading(value) {
      loading.textContent = value ? "Chargement…" : "";
    }

    function setMode(mode) {
      const focusWasInNavigation = navigation.contains(document.activeElement);
      play.dataset.displayMode = mode;
      navigation.hidden = mode !== "theme";
      if (navigation.hidden && focusWasInNavigation) {
        experienceMount.querySelector("iframe")?.focus();
      }
    }

    return {
      experienceMount,
      renderCatalogue(apps) {
        for (const app of apps) {
          const item = document.createElement("li");
          const button = document.createElement("button");
          button.type = "button";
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
        setMode(state.mode);
        setLoading(true);
        if (navigation.hidden) experienceMount.querySelector("iframe")?.focus();
        else homeButton.focus();
      },
      updateDisplay({ payload, availability, waitingForActivation }) {
        setMode(payload.mode);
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
        const wasWaiting = !activation.hidden;
        const focusWasInActivation = activation.contains(document.activeElement);
        activation.hidden = navigation.hidden || !waitingForActivation;
        if (!wasWaiting && !activation.hidden) activateButton.focus();
        if (wasWaiting && activation.hidden && focusWasInActivation) homeButton.focus();
        displayStatus.textContent = displayFeedback[payload.reason] ?? "";
      },
      setPageCloseVisible(visible) {
        const hadFocus = document.activeElement === pageCloseButton;
        pageCloseButton.hidden = !visible;
        if (!visible && hadFocus) experienceMount.querySelector("iframe")?.focus();
      },
      setLoading,
      showHome(id) {
        setLoading(false);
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
};
