import { mountTheme, themePicker } from "../theme-view.js";

export default {
  id: "catalogue",
  label: "Catalogue",
  displayModes: ["theme", "page", "fullscreen"],

  mount(root, actions, selection) {
    return mountTheme(root, `
      <main class="catalogue-home launcher-home">
        <h1>From Play to Prevention</h1>
        <h2>Expériences</h2>
        <ul class="catalogue-list launcher-list" aria-label="Expériences"></ul>
        <p class="launcher-status" role="status">Chargement…</p>
        ${themePicker}
      </main>
    `, actions, selection);
  }
};
