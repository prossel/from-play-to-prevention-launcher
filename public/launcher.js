import theme from "./themes/catalogue/theme.js";

const catalogueUrl = new URL("./catalog.json", import.meta.url);
const baselineDisplayModes = ["theme"];
const apps = new Map();
let session = null;

const view = theme.mount(document.querySelector("#launcher"), { launch, exit });
loadCatalogue();

async function loadCatalogue() {
  try {
    const response = await fetch(catalogueUrl, {
      mode: "same-origin",
      redirect: "error",
      signal: AbortSignal.timeout(3000)
    });
    if (!response.ok) throw new Error(`Catalogue HTTP ${response.status}`);

    const { apps: entries } = await response.json();
    if (!Array.isArray(entries)) throw new Error("Invalid catalogue");

    for (const entry of entries) {
      const app = resolveEntry(entry, response.url);
      if (app && !apps.has(app.id)) apps.set(app.id, app);
    }

    await Promise.all([...apps.values()].map(async (app) => {
      app.title = await discoverTitle(app);
    }));
    view.renderCatalogue(apps.values());
  } catch (error) {
    console.error(error);
    view.showCatalogueStatus("Impossible de charger le catalogue.");
  }
}

function resolveEntry(entry, baseUrl) {
  if (!entry || typeof entry.id !== "string" || !entry.id.trim()) return null;
  if (typeof entry.url !== "string" || !entry.url.trim()) return null;

  let url;
  try {
    url = new URL(entry.url, baseUrl);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  if (url.origin !== location.origin || url.username || url.password) return null;

  return { id: entry.id, url, displayModes: baselineDisplayModes };
}

async function discoverTitle(app) {
  try {
    const response = await fetch(app.url, {
      credentials: "omit",
      mode: "same-origin",
      redirect: "error",
      signal: AbortSignal.timeout(1200)
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
      return app.id;
    }

    const page = document.createElement("template");
    page.innerHTML = await response.text();
    return page.content.querySelector("title")?.textContent.trim() || app.id;
  } catch {
    return app.id;
  }
}

function launch(id) {
  const app = apps.get(id);
  if (session || !app) return;

  const mode = ["theme", "page"].find((candidate) =>
    app.displayModes.includes(candidate) && theme.displayModes.includes(candidate)
  );
  if (!mode) {
    view.showCatalogueStatus("Cette expérience est incompatible avec ce thème.");
    return;
  }

  const frame = document.createElement("iframe");
  frame.title = app.title;
  frame.src = app.url.href;

  const loadingTimer = setTimeout(() => view.setLoading(false), 1200);
  session = { id, frame, loadingTimer };
  view.experienceMount.append(frame);
  view.showExperience({ mode, title: app.title });
}

function exit() {
  if (!session) return;

  const { id, frame, loadingTimer } = session;
  session = null;
  clearTimeout(loadingTimer);
  frame.remove();
  view.showHome(id);
}
