import { mountTheme, themePicker } from "../theme-view.js";

export default {
  id: "phone",
  label: "Téléphone",
  displayModes: ["theme", "page", "fullscreen"],

  mount(root, actions, selection) {
    return mountTheme(root, `
      <main class="phone-home launcher-home">
        <h1>From Play<br>to Prevention</h1>
        <section aria-labelledby="phone-experiences">
          <h2 id="phone-experiences">Les expériences</h2>
          <ul class="phone-apps launcher-list" aria-labelledby="phone-experiences"></ul>
          <p class="launcher-status" role="status">Chargement…</p>
        </section>
        ${themePicker}
      </main>
    `, actions, selection);
  }
};
