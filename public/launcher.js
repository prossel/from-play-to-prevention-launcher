import catalogueTheme from "./themes/catalogue/theme.js";
import phoneTheme from "./themes/phone/theme.js";
import desktopTheme from "./themes/desktop/theme.js";
import feedTheme from "./themes/feed/theme.js";
import { createDisplayController, displayModes } from "./display.js";
import { createInstallController } from "./install.js";

const catalogueUrl = new URL("./catalog.json", import.meta.url);
const channel = "from-play-to-prevention";
const protocolVersion = 1;
const baselineDisplayModes = ["theme"];
const themes = [catalogueTheme, phoneTheme, desktopTheme, feedTheme];
const preferenceKey = "launcher.theme";
const previewKey = "launcher.previewUrl";
const themeById = new Map(themes.map((theme) => [theme.id, theme]));
const apps = new Map();
let linkedAppId = null;
let cardHash = location.hash;
let catalogueLoaded = false;
let catalogueError = "";
let previewStatus = "";
let preferredTheme = readThemePreference();
let theme;
let view;
let session = null;

const root = document.querySelector("#launcher");
const install = createInstallController((available) => view?.setInstallAvailability(available));
const actions = {
  launch,
  exit,
  selectTheme,
  addPreview,
  removePreview,
  requestInstall: install.request,
  requestDisplayMode: (mode) => display.request(mode, "theme"),
  activateFullscreen: () => display.activate(),
  cancelFullscreen: () => display.cancel()
};
const display = createDisplayController(root, reportDisplay);
restorePreviews();
readCardLink();
mountSelectedTheme();
window.addEventListener("message", receiveMessage);
window.addEventListener("popstate", restorePageMode);
window.addEventListener("hashchange", () => {
  cardHash = location.hash;
  readCardLink();
  showLinkedCard();
});
loadCatalogue();

function readCardLink() {
  linkedAppId = null;
  const fragment = location.hash.slice(1);
  if (!fragment) return;
  let previewUrl;
  try {
    if (fragment.startsWith("preview=")) {
      previewUrl = decodeURIComponent(fragment.slice("preview=".length));
    } else {
      linkedAppId = decodeURIComponent(fragment);
      return;
    }
  } catch {
    return;
  }
  const preview = resolvePreview(previewUrl);
  if (!preview) return;
  const existing = getPreviews().find((app) => app.url.href === preview.url.href);
  linkedAppId = (existing ?? preview).id;
  if (!existing) {
    preview.temporary = true;
    loadPreview(preview);
  }
}

function showLinkedCard() {
  if (!linkedAppId || session) return;
  if (theme === feedTheme) renderApps();
  else mountSelectedTheme();
}

function restorePreviews() {
  let urls;
  try {
    const stored = localStorage.getItem(previewKey);
    if (!stored) return;
    // Earlier versions stored one URL under the same key.
    urls = stored.startsWith("[") ? JSON.parse(stored) : [stored];
  } catch {
    return;
  }
  const seen = new Set();
  for (const value of urls) {
    const app = resolvePreview(value);
    if (!app || seen.has(app.url.href)) continue;
    seen.add(app.url.href);
    loadPreview(app);
  }
}

function resolvePreview(value) {
  const url = resolveExperienceUrl(value, location.href);
  if (!url) return null;

  return {
    id: Symbol(),
    url,
    preview: true,
    title: url.origin === location.origin ? "Expérience de test" : url.host
  };
}

function addPreview(url) {
  if (session) return false;

  const app = resolvePreview(url);
  if (!app) {
    previewStatus = "Saisissez une adresse HTTP ou HTTPS sans identifiants, ou un chemin local.";
    renderApps();
    return false;
  }
  const existing = getPreviews().find((preview) => preview.url.href === app.url.href);
  if (existing && !existing.temporary) {
    previewStatus = "Cette adresse est déjà dans les expériences de test.";
    renderApps();
    return false;
  }

  if (existing) existing.temporary = false;
  else loadPreview(app);
  previewStatus = savePreviews() ? "Expérience ajoutée au catalogue." :
    "Expérience ajoutée pour cette visite. Le navigateur n’a pas pu l’enregistrer.";
  renderApps();
  return true;
}

async function loadPreview(app) {
  apps.set(app.id, app);
  await discoverApp(app);
  if (apps.has(app.id)) renderApps();
}

function removePreview(id) {
  if (session || !apps.get(id)?.preview) return;

  apps.delete(id);
  previewStatus = savePreviews() ? "Expérience de test retirée." :
    "Expérience retirée de cette page. Le navigateur n’a pas pu enregistrer la modification.";
  renderApps();
}

function getPreviews() {
  return [...apps.values()].filter((app) => app.preview);
}

function savePreviews() {
  try {
    const urls = getPreviews().filter((app) => !app.temporary).map((app) => app.url.href);
    if (urls.length > 0) localStorage.setItem(previewKey, JSON.stringify(urls));
    else localStorage.removeItem(previewKey);
    return true;
  } catch {
    return false;
  }
}

function renderApps() {
  const catalogue = [...apps.values()].filter((app) => !app.preview);
  const previews = getPreviews();
  view.renderCatalogue([...catalogue, ...previews]);
  view.showPreviewStatus(previewStatus);

  const emptyStatus = apps.size ? "" : "Aucune expérience disponible.";
  view.showCatalogueStatus(catalogueError || (catalogueLoaded ? emptyStatus : "Chargement…"));
  if (!session && linkedAppId && (catalogueLoaded || catalogueError) && apps.get(linkedAppId)?.displayModes) {
    const id = linkedAppId;
    linkedAppId = null;
    view.revealApp(id);
  }
}

function readThemePreference() {
  try {
    return themeById.get(localStorage.getItem(preferenceKey)) ?? null;
  } catch {
    return null;
  }
}

function selectTheme(id) {
  if (session || (id !== null && !themeById.has(id))) return;

  linkedAppId = null;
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
  theme = linkedAppId ? feedTheme : preferredTheme ?? feedTheme;
  root.className = `${theme.id}-theme`;
  view = theme.mount(root, actions, {
    themes,
    preferredId: linkedAppId && preferredTheme ? feedTheme.id : preferredTheme?.id ?? ""
  });
  view.setInstallAvailability(install.available());
  renderApps();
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

    const catalogue = new Map();
    for (const entry of entries) {
      const app = resolveEntry(entry, response.url);
      if (app && !catalogue.has(app.id)) catalogue.set(app.id, app);
    }

    await Promise.all([...catalogue.values()].map(discoverApp));
    for (const app of catalogue.values()) apps.set(app.id, app);
    catalogueLoaded = true;
  } catch (error) {
    console.error(error);
    catalogueError = "Impossible de charger le catalogue.";
  }
  renderApps();
}

async function discoverApp(app) {
  const page = await discoverPage(app.url);
  const metadata = await discoverMetadata(page?.url ?? app.url);
  app.title = metadata?.title || page?.title || app.title || app.id;
  app.displayModes = metadata?.displayModes ?? baselineDisplayModes;
  app.previewImageUrl = metadata?.previewImageUrl;
  app.iconUrls = [...new Set([metadata?.iconUrl, ...(page?.iconUrls ?? []),
    new URL("/favicon.ico", app.url).href].filter(Boolean))];
}

function resolveEntry(entry, baseUrl) {
  if (!entry || typeof entry.id !== "string" || !entry.id.trim()) return null;

  const url = resolveExperienceUrl(entry.url, baseUrl);
  if (!url || (url.origin !== location.origin && url.protocol !== "https:")) return null;
  return { id: entry.id, url };
}

function resolveExperienceUrl(value, baseUrl) {
  if (typeof value !== "string" || !value.trim()) return null;

  try {
    const url = new URL(value, baseUrl);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

async function discoverPage(url) {
  try {
    const response = await fetchEntryPage(url);
    if (!response.ok) return null;

    const finalUrl = new URL(response.url);
    if (finalUrl.origin !== url.origin) return null;
    if (!response.headers.get("content-type")?.includes("text/html")) return { url: finalUrl };

    const page = document.createElement("template");
    page.innerHTML = await response.text();
    const baseUrl = resolvePresentationUrl(page.content.querySelector("base[href]")?.getAttribute("href"), finalUrl) ?? finalUrl;
    const iconUrls = Array.from(page.content.querySelectorAll('link[rel~="icon" i][href]'), (link) =>
      resolvePresentationUrl(link.getAttribute("href"), baseUrl));
    return { url: finalUrl, title: page.content.querySelector("title")?.textContent.trim(), iconUrls };
  } catch {
    return null;
  }
}

function resolvePresentationUrl(value, baseUrl) {
  return resolveExperienceUrl(value, baseUrl)?.href;
}

async function fetchEntryPage(url) {
  const signal = AbortSignal.timeout(1200);
  try {
    return await fetchExperienceFile(url, { redirect: "follow", signal });
  } catch (error) {
    if (!(error instanceof TypeError) || url.origin === location.origin || !/\/[^/.]+$/.test(url.pathname)) {
      throw error;
    }

    // Some hosts omit CORS headers on directory redirects but allow reads of the folder itself.
    const folderUrl = new URL(url);
    folderUrl.pathname += "/";
    return fetchExperienceFile(folderUrl, { signal });
  }
}

function fetchExperienceFile(url, { redirect = "error", signal = AbortSignal.timeout(1200) } = {}) {
  return fetch(url, {
    credentials: "omit",
    mode: "cors",
    redirect,
    signal
  });
}

async function discoverMetadata(url) {
  try {
    const response = await fetchExperienceFile(new URL("./experience.json", url));
    if (!response.ok) return null;
    const metadata = await response.json();
    if (metadata?.schemaVersion !== 1) return null;

    const modes = metadata.displayModes;
    const validModes = Array.isArray(modes) && modes.length > 0 &&
      modes.every((mode) => displayModes.includes(mode)) && new Set(modes).size === modes.length;
    return {
      title: typeof metadata.title === "string" ? metadata.title.trim() : "",
      iconUrl: resolvePresentationUrl(metadata.icon, response.url),
      previewImageUrl: resolvePresentationUrl(metadata.previewImage, response.url),
      displayModes: validModes ? modes : baselineDisplayModes
    };
  } catch {
    return null;
  }
}

function launch(id) {
  const app = apps.get(id);
  if (session || !app?.displayModes) return;

  const mode = display.start(app.displayModes, theme.displayModes);
  if (!mode) {
    view.showCatalogueStatus("Cette expérience est incompatible avec ce thème.");
    return;
  }

  const frame = document.createElement("iframe");
  frame.title = app.title;
  if (app.url.origin !== location.origin) {
    frame.sandbox.add("allow-scripts", "allow-same-origin", "allow-forms");
  }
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
  current.pageDisplayHidden = false;
  if (current.sessionId) {
    current.sessionId = null;
    view.setNavigationVisible(true);
    display.reload();
  }
  current.sessionId = createSessionToken();
  current.requestIds = new Set();
  send("launcher.init");
  display.snapshot();
}

function createSessionToken() {
  // Private-network HTTP allows getRandomValues but may not expose randomUUID.
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")).join("");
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
      session.pageHistoryId ??= createSessionToken();
      if (history.state?.launcherPage !== session.pageHistoryId) {
        history.pushState({ ...history.state, launcherPage: session.pageHistoryId }, "");
      }
    }
  }
  view.updateDisplay(update);
  updatePageControls();
  if (!session?.sessionId) return;
  if (session.sentAvailability !== session.sessionId) {
    session.sentAvailability = session.sessionId;
    send("launcher.display.available", { payload: update.availability });
  }
  send("launcher.display.changed", { requestId: update.requestId, payload: update.payload });
}

function updatePageControls() {
  const inPage = session?.mode === "page";
  view.setPageCloseVisible(inPage && !session.pageCloseHidden);
  view.setPageDisplayVisible(!session?.pageDisplayHidden);
}

function restorePageMode(event) {
  if (!session?.pageHistoryId || location.hash !== cardHash) return;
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
    updatePageControls();
    return;
  }
  if (message.type === "launcher.pageDisplay.hide" || message.type === "launcher.pageDisplay.show") {
    session.pageDisplayHidden = message.type === "launcher.pageDisplay.hide";
    updatePageControls();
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
  showLinkedCard();
}
