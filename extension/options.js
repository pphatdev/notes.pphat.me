import { DEFAULT_URL, getStartUrl, normaliseUrl, setStartUrl } from "./shared.js";

const form = /** @type {HTMLFormElement} */ (document.getElementById("form"));
const input = /** @type {HTMLInputElement} */ (document.getElementById("url"));
const status = /** @type {HTMLElement} */ (document.getElementById("status"));

input.value = await getStartUrl();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const url = normaliseUrl(input.value);
  if (!url) {
    status.textContent = "Use an https address, or http://localhost.";
    return;
  }
  await setStartUrl(url === DEFAULT_URL ? null : url);
  input.value = url;
  status.textContent = "Saved. Open a new tab to see it.";
});

document.getElementById("reset")?.addEventListener("click", async () => {
  await setStartUrl(null);
  input.value = DEFAULT_URL;
  status.textContent = "Back to notes.pphat.me.";
});
