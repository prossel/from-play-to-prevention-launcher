import catalogueTheme from "./themes/catalogue/theme.js";
import phoneTheme from "./themes/phone/theme.js";
import desktopTheme from "./themes/desktop/theme.js";
import { createDisplayController, displayModes } from "./display.js";

const catalogueUrl = new URL("./catalog.json", import.meta.url);
const channel = "from-play-to-prevention";
const protocolVersion = 1;
const baselineDisplayModes = ["theme"];
const themes = [catalogueTheme, phoneTheme, desktopTheme];
const preferenceKey = "launcher.theme";
const themeById = new Map(themes.map((theme) => [theme.id, theme]));
const apps = new Map();
let catalogueLoaded = false;
let catalogueError = "";
let preferredTheme = readThemePreference();
let theme;
let view;
let session = null;

const root = document.querySelector("#launcher");
const actions = {
  launch,
  exit,
  selectTheme,
  requestDisplayMode: (mode) => display.request(mode, "theme"),
  activateFullscreen: () => display.activate(),
  cancelFullscreen: () => display.cancel()
};
const display = createDisplayController(root, reportDisplay);
mountSelectedTheme();
window.addEventListener("message", receiveMessage);
window.addEventListener("popstate", restorePageMode);
loadCatalogue();

function readThemePreference() {
  try {
    return themeById.get(localStorage.getItem(preferenceKey)) ?? null;
  } catch {
    return null;
  }
}

function selectTheme(id) {
  if (session || (id !== null && !themeById.has(id))) return;

  preferredTheme = themeById.get(id) ?? null;
  try {
    if (preferredTheme) localStorage.setItem(preferenceKey, preferredTheme.id);
    else localStorage.removeItem(preferenceKey);
  } catch {
    // The selection still works for this visit when storage is unavailable.
  }
  mountSelectedTheme();
  view.focusThemeChoice();
}

function mountSelectedTheme() {
  theme = preferredTheme ?? catalogueTheme;
  root.className = `${theme.id}-theme`;
  view = theme.mount(root, actions, {
    themes,
    preferredId: preferredTheme?.id ?? ""
  });
  if (catalogueLoaded) view.renderCatalogue(apps.values());
  if (catalogueError) view.showCatalogueStatus(catalogueError);
}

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
      const [pageTitle, metadata] = await Promise.all([discoverTitle(app), discoverMetadata(app)]);
      app.title = metadata?.title || pageTitle;
      app.displayModes = metadata?.displayModes ?? baselineDisplayModes;
    }));
    catalogueLoaded = true;
    view.renderCatalogue(apps.values());
  } catch (error) {
    console.error(error);
    catalogueError = "Impossible de charger le catalogue.";
    view.showCatalogueStatus(catalogueError);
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

  return { id: entry.id, url };
}

async function discoverTitle(app) {
  try {
    const response = await fetchExperienceFile(app.url);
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

function fetchExperienceFile(url) {
  return fetch(url, {
    credentials: "omit",
    mode: "same-origin",
    redirect: "error",
    signal: AbortSignal.timeout(1200)
  });
}

async function discoverMetadata(app) {
  try {
    const response = await fetchExperienceFile(new URL("./experience.json", app.url));
    if (!response.ok) return null;
    const metadata = await response.json();
    if (metadata?.schemaVersion !== 1) return null;

    const modes = metadata.displayModes;
    const validModes = Array.isArray(modes) && modes.length > 0 &&
      modes.every((mode) => displayModes.includes(mode)) && new Set(modes).size === modes.length;
    return {
      title: typeof metadata.title === "string" ? metadata.title.trim() : "",
      displayModes: validModes ? modes : baselineDisplayModes
    };
  } catch {
    return null;
  }
}

function launch(id) {
  const app = apps.get(id);
  if (session || !app) return;

  const mode = display.start(app.displayModes, theme.displayModes);
  if (!mode) {
    view.showCatalogueStatus("Cette expérience est incompatible avec ce thème.");
    return;
  }

  const frame = document.createElement("iframe");
  frame.title = app.title;
  const loadingTimer = setTimeout(() => view.setLoading(false), 1200);
  const current = { id, frame, origin: app.url.origin, loadingTimer };
  session = current;
  frame.addEventListener("load", () => initializeDocument(current));
  frame.src = app.url.href;
  view.experienceMount.append(frame);
  view.showExperience({ mode, title: app.title });
  display.snapshot();
}

function initializeDocument(current) {
  if (current !== session) return;
  current.pageCloseHidden = false;
  if (current.sessionId) {
    current.sessionId = null;
    view.setNavigationVisible(true);
    display.reload();
  }
  current.sessionId = crypto.randomUUID();
  current.requestIds = new Set();
  send("launcher.init");
  display.snapshot();
}

function send(type, fields) {
  if (!session?.sessionId) return;
  session.frame.contentWindow.postMessage(
    { channel, protocolVersion, sessionId: session.sessionId, type, ...fields },
    session.origin
  );
}

function reportDisplay(update) {
  if (session) {
    session.mode = update.payload.mode;
    // Browser Back restores the framed layout for basic experiences.
    if (session.mode === "page" && !update.availability.commonModes.includes("page")) {
      session.pageHistoryId ??= crypto.randomUUID();
      if (history.state?.launcherPage !== session.pageHistoryId) {
        history.pushState({ ...history.state, launcherPage: session.pageHistoryId }, "");
      }
    }
  }
  view.updateDisplay(update);
  updatePageClose();
  if (!session?.sessionId) return;
  if (session.sentAvailability !== session.sessionId) {
    session.sentAvailability = session.sessionId;
    send("launcher.display.available", { payload: update.availability });
  }
  send("launcher.display.changed", { requestId: update.requestId, payload: update.payload });
}

function updatePageClose() {
  view.setPageCloseVisible(session?.mode === "page" && !session.pageCloseHidden);
}

function restorePageMode(event) {
  if (!session?.pageHistoryId) return;
  if (event.state?.launcherPage === session.pageHistoryId) {
    if (session.mode === "theme") display.request("page", "browser");
  } else if (session.mode === "page") {
    if (theme.displayModes.includes("theme")) display.request("theme", "browser");
    else exit();
  }
}

function receiveMessage(event) {
  if (!session?.sessionId || event.source !== session.frame.contentWindow ||
      event.origin !== session.origin) return;
  const message = event.data;
  if (message?.channel !== channel || message.protocolVersion !== protocolVersion ||
      message.sessionId !== session.sessionId) return;

  if (message.type === "experience.exit") {
    exit();
    return;
  }
  if (message.type === "launcher.navigation.hide" || message.type === "launcher.navigation.show") {
    view.setNavigationVisible(message.type === "launcher.navigation.show");
    return;
  }
  if (message.type === "launcher.pageClose.hide" || message.type === "launcher.pageClose.show") {
    session.pageCloseHidden = message.type === "launcher.pageClose.hide";
    updatePageClose();
    return;
  }
  if (message.type !== "launcher.display.request") return;

  const { requestId, payload } = message;
  if (typeof requestId !== "string" || !requestId.trim() || session.requestIds.has(requestId)) return;
  session.requestIds.add(requestId);
  display.request(payload?.mode, "experience", requestId);
}

function exit() {
  if (!session) return;

  const { id, frame, loadingTimer, pageHistoryId } = session;
  session = null;
  clearTimeout(loadingTimer);
  frame.remove();
  view.showHome(id);
  display.end();
  if (pageHistoryId && history.state?.launcherPage === pageHistoryId) history.back();
}
