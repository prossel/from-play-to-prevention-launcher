import { mountTheme, themePicker } from "../theme-view.js";

export default {
  id: "desktop",
  label: "Bureau",
  displayModes: ["theme", "page", "fullscreen"],

  mount(root, actions, selection) {
    return mountTheme(root, `
      <main class="desktop-home launcher-home">
        <header class="desktop-header">
          <h1>From Play to Prevention</h1>
        </header>
        <div class="desktop-workspace">
          <section class="desktop-window" aria-labelledby="desktop-experiences">
            <h2 id="desktop-experiences">Les expériences</h2>
            <ul class="desktop-apps launcher-list" aria-labelledby="desktop-experiences"></ul>
            <p class="launcher-status" role="status">Chargement…</p>
          </section>
        </div>
        <footer class="desktop-taskbar">
          ${themePicker}
        </footer>
      </main>
    `, actions, selection);
  }
};
