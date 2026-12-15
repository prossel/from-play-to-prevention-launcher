import { loadArtwork, mountTheme, themePicker } from "../theme-view.js";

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
  button.prepend(artwork);
}

function enableMouseDrag(scroller) {
  let drag;
  let suppressClick = false;

  scroller.addEventListener("pointerdown", (event) => {
    suppressClick = false;
    if (event.pointerType !== "mouse" || event.button !== 0 ||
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
    scroller.classList.remove("is-dragging");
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
  label: "feed",
  displayModes: ["theme", "page", "fullscreen"],

  mount(root, actions, selection) {
    const view = mountTheme(root, `
      <main class="feed-home launcher-home">
        <header class="feed-header">
          <h1>From Play to Prevention</h1>
          ${themePicker}
          <p class="launcher-status" role="status">Chargement…</p>
        </header>
        <div class="feed-scroll">
          <ul class="feed-list launcher-list" aria-label="Expériences"></ul>
        </div>
      </main>
    `, actions, selection, renderFeedArtwork);
    enableMouseDrag(root.querySelector(".feed-scroll"));
    return view;
  }
};
