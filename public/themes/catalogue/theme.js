export default {
  id: "catalogue",
  displayModes: ["theme"],

  mount(root, { launch, exit }) {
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
          <button type="button">Accueil</button>
          <span class="catalogue-title"></span>
          <span class="catalogue-loading" role="status"></span>
        </nav>
        <main class="catalogue-experience"></main>
      </div>
    `;

    const home = root.querySelector(".catalogue-home");
    const list = root.querySelector(".catalogue-list");
    const status = root.querySelector(".catalogue-status");
    const play = root.querySelector(".catalogue-play");
    const homeButton = play.querySelector("button");
    const title = root.querySelector(".catalogue-title");
    const loading = root.querySelector(".catalogue-loading");
    const launchButtons = new Map();
    homeButton.addEventListener("click", exit);

    function setLoading(value) {
      loading.textContent = value ? "Chargement…" : "";
    }

    return {
      experienceMount: root.querySelector(".catalogue-experience"),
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
        play.dataset.displayMode = state.mode;
        home.hidden = true;
        play.hidden = false;
        setLoading(true);
        homeButton.focus();
      },
      setLoading,
      showHome(id) {
        setLoading(false);
        play.hidden = true;
        home.hidden = false;
        status.textContent = "";
        launchButtons.get(id)?.focus();
      }
    };
  }
};
