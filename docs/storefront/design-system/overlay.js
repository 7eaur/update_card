const dialog = document.querySelector("#overlay");
const panel = dialog.querySelector(".overlay-panel");
let opener;
let backdropPressed;

export function openOverlay({ variant, title, content, trigger }) {
  opener = trigger;
  backdropPressed = false;
  dialog.dataset.variant = variant;
  dialog.querySelector("h2").textContent = title;
  dialog.querySelector(".overlay-content").innerHTML = content;
  dialog.showModal();
  document.documentElement.classList.add("overlay-open");
  dialog.querySelector("[data-close-overlay]").focus();
}

export function closeOverlay({ restoreFocus = true } = {}) {
  if (!dialog.open) return;
  const trigger = opener;
  opener = null;
  dialog.close();
  document.documentElement.classList.remove("overlay-open");
  if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
}

dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeOverlay();
});

dialog.addEventListener("pointerdown", (event) => {
  backdropPressed = !panel.contains(event.target);
});

dialog.addEventListener("click", (event) => {
  if (event.target.closest("[data-close-overlay]") ||
      (backdropPressed && !panel.contains(event.target))) closeOverlay();
  backdropPressed = false;
});

dialog.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const controls = [...dialog.querySelectorAll("a[href], button:enabled, select:enabled")];
  const first = controls[0];
  const last = controls.at(-1);
  const boundary = event.shiftKey ? first : last;
  if (document.activeElement !== boundary) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
});
