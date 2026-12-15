import { icon, loadArtwork, mountTheme, themePicker } from "../theme-view.js";

const heartIcon = icon("M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1 7.8 7.8 7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8Z");
const shareIcon = icon("M12 15V3m-4 4 4-4 4 4M6 12H4v9h16v-9h-2");
const unsavedEngagement = new Map();

function renderFeedArtwork(button, { previewImageUrl, iconUrls }) {
  const artwork = document.createElement("span");
  artwork.className = "feed-artwork";
  artwork.setAttribute("aria-hidden", "true");
  const symbol = document.createElement("span");
  symbol.className = "feed-play-symbol";
  artwork.append(symbol);
  const sources = previewImageUrl ? [previewImageUrl, ...iconUrls] : iconUrls;
  artwork.append(loadArtwork(sources, (url) => {
    artwork.dataset.image = url === previewImageUrl ? "preview" : "icon";
  }));
  button.append(artwork);
}

function saveEngagement(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    unsavedEngagement.delete(key);
  } catch {
    unsavedEngagement.set(key, state);
  }
  return state;
}

function readEngagement(key) {
  if (unsavedEngagement.has(key)) return unsavedEngagement.get(key);
  try {
    const state = JSON.parse(localStorage.getItem(key));
    if (typeof state?.liked === "boolean" && Number.isSafeInteger(state.likes) &&
        state.likes >= 10 && state.likes <= 100 &&
        Number.isSafeInteger(state.shares) && state.shares >= 10) return state;
  } catch {
    // Start with the current visit's state if storage cannot be read.
  }
  const initialCount = () => 10 + Math.floor(Math.random() * 91);
  return saveEngagement(key, {
    liked: false,
    likes: initialCount(),
    shares: initialCount()
  });
}

function renderFeedActions(item, app) {
  const key = app.preview ? `launcher.feed.preview:${app.url.href}` : `launcher.feed.app:${app.id}`;
  const footer = document.createElement("div");
  footer.className = "feed-footer";
  footer.innerHTML = `
    <div class="feed-actions">
      <button type="button" class="feed-like" aria-pressed="false">${heartIcon}<span></span></button>
      <button type="button" class="feed-share">${shareIcon}<span></span></button>
    </div>
    <p class="feed-share-status" role="status"></p>
    <input type="text" class="feed-share-link" aria-label="Lien de la carte" readonly hidden>
  `;
  const like = footer.querySelector(".feed-like");
  const share = footer.querySelector(".feed-share");
  const status = footer.querySelector(".feed-share-status");
  const link = footer.querySelector(".feed-share-link");
  let sharing = false;
  let awaitingCopy = false;
  let copyFeedbackTimer;

  function update({ liked, likes, shares }) {
    const likeCount = likes + Number(liked);
    like.lastElementChild.textContent = likeCount;
    like.setAttribute("aria-pressed", String(liked));
    like.setAttribute("aria-label", `J’aime (${likeCount})`);
    share.lastElementChild.textContent = shares;
    share.setAttribute("aria-label", `Partager (${shares})`);
  }

  function recordShare(message) {
    const state = readEngagement(key);
    update(saveEngagement(key, { ...state, shares: state.shares + 1 }));
    status.textContent = message;
  }

  function confirmCopy() {
    recordShare("Lien copié.");
    copyFeedbackTimer = setTimeout(() => { status.textContent = ""; }, 10_000);
  }

  like.addEventListener("click", () => {
    const state = readEngagement(key);
    update(saveEngagement(key, { ...state, liked: !state.liked }));
  });

  share.addEventListener("click", async () => {
    if (sharing) return;
    sharing = true;
    awaitingCopy = false;
    clearTimeout(copyFeedbackTimer);
    status.textContent = "";
    link.hidden = true;
    const url = new URL(location.href);
    url.search = "";
    url.hash = app.preview ? `preview=${encodeURIComponent(app.url.href)}` : encodeURIComponent(app.id);
    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title: app.title, url: url.href });
          recordShare("Lien partagé.");
          return;
        } catch (error) {
          if (error.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(url.href);
        confirmCopy();
      } catch {
        link.value = url.href;
        link.hidden = false;
        awaitingCopy = true;
        status.textContent = "Copiez ce lien pour partager la carte.";
        link.focus();
        link.select();
      }
    } finally {
      sharing = false;
    }
  });

  link.addEventListener("copy", () => {
    if (!awaitingCopy) return;
    awaitingCopy = false;
    confirmCopy();
  });

  update(readEngagement(key));
  item.append(footer);
}

function mountTitleControls(home) {
  const header = home.querySelector(".feed-header");
  const title = header.querySelector(".feed-title-toggle");
  header.querySelector(".launcher-theme-picker > label").id = "feed-theme-control";
  header.querySelector(".launcher-preview-toggle").id = "feed-edit-control";
  let hovering = false;
  let expanded = false;

  function update() {
    const visible = hovering || expanded;
    header.classList.toggle("shows-controls", visible);
    title.setAttribute("aria-expanded", String(visible));
  }

  header.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    hovering = true;
    update();
  });
  header.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    hovering = false;
    update();
  });
  header.addEventListener("click", (event) => {
    if (hovering && event.detail > 0) return;
    const control = event.target.closest("button, label, #launcher-preview-panel");
    if (control && control !== title) return;
    expanded = !expanded;
    update();
  });
  home.addEventListener("pointerdown", (event) => {
    if (!expanded || header.contains(event.target)) return;
    expanded = false;
    update();
  });
  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !expanded) return;
    expanded = false;
    title.focus();
    update();
  });

  return title;
}

function enableScrollLoop(scroller) {
  const list = scroller.querySelector(".launcher-list");
  const before = list.previousElementSibling;
  const after = list.nextElementSibling;
  before.classList.add("launcher-list");
  after.classList.add("launcher-list");

  function syncCopies() {
    const cards = [...list.children];
    const repeatedCards = cards.length > 1 ? cards : [];
    const top = list.getBoundingClientRect().top;
    scroller.classList.add("is-repositioning");
    for (const copy of [before, after]) {
      copy.classList.toggle("is-editing", list.classList.contains("is-editing"));
      copy.replaceChildren(...repeatedCards.map((card) => card.cloneNode(true)));
    }
    scroller.scrollTop += list.getBoundingClientRect().top - top;
    scroller.classList.remove("is-repositioning");
  }

  // Keep the visual copies in sync with artwork, card actions and test entries.
  new MutationObserver(syncCopies).observe(list, {
    childList: true,
    subtree: true,
    attributes: true
  });

  let settleTimer;
  function wrapScroll() {
    clearTimeout(settleTimer);
    if (!before.firstElementChild || !scroller.clientHeight ||
        scroller.classList.contains("is-dragging")) return;

    const bounds = list.getBoundingClientRect();
    const center = scroller.getBoundingClientRect().top + scroller.clientHeight / 2;
    if (center >= bounds.top && center <= bounds.bottom) return;

    const copy = center < bounds.top ? before : after;
    // Move by one catalogue length, preserving the visible offset within the card.
    scroller.scrollTop += bounds.top - copy.getBoundingClientRect().top;
  }

  function scheduleWrap() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(wrapScroll, 150);
  }

  if ("onscrollend" in scroller) scroller.addEventListener("scrollend", wrapScroll);
  else scroller.addEventListener("scroll", scheduleWrap);
  return scheduleWrap;
}

function enableMouseDrag(scroller, scheduleWrap) {
  let drag;
  let suppressClick = false;

  scroller.addEventListener("pointerdown", (event) => {
    suppressClick = false;
    if (event.pointerType !== "mouse" || event.button !== 0 ||
        event.target.closest("input") ||
        event.clientX >= scroller.getBoundingClientRect().left + scroller.clientWidth) return;
    drag = { id: event.pointerId, y: event.clientY, scrollTop: scroller.scrollTop };
  });

  scroller.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    const offset = event.clientY - drag.y;
    if (!suppressClick) {
      if (Math.abs(offset) < 6) return;
      suppressClick = true;
      scroller.setPointerCapture(drag.id);
      scroller.classList.add("is-dragging");
    }
    scroller.scrollTop = drag.scrollTop - offset;
  });

  function endDrag(event) {
    if (event.pointerId !== drag?.id) return;
    if (event.type === "pointerleave" && scroller.hasPointerCapture(event.pointerId)) return;
    drag = undefined;
    if (scroller.classList.contains("is-dragging")) {
      scroller.classList.remove("is-dragging");
      scheduleWrap();
    }
  }

  for (const type of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) {
    scroller.addEventListener(type, endDrag);
  }
  scroller.addEventListener("click", (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.stopPropagation();
  }, { capture: true });
}

export default {
  id: "feed",
  label: "Feed",
  displayModes: ["theme", "page", "fullscreen"],

  mount(root, actions, selection) {
    const view = mountTheme(root, `
      <main class="feed-home launcher-home">
        <header class="feed-header">
          <h1><button type="button" class="feed-title-toggle" aria-expanded="false"
            aria-controls="feed-theme-control feed-edit-control">From Play to Prevention</button></h1>
          ${themePicker}
          <p class="launcher-status" role="status">Chargement…</p>
        </header>
        <div class="feed-scroll">
          <div class="feed-track">
            <ul class="feed-list" aria-hidden="true" inert></ul>
            <ul class="feed-list launcher-list" aria-label="Expériences"></ul>
            <ul class="feed-list" aria-hidden="true" inert></ul>
          </div>
        </div>
      </main>
    `, actions, selection, renderFeedArtwork, renderFeedActions);
    const title = mountTitleControls(root.querySelector(".feed-home"));
    const scroller = root.querySelector(".feed-scroll");
    enableMouseDrag(scroller, enableScrollLoop(scroller));
    return { ...view, focusThemeChoice: () => title.focus() };
  }
};
