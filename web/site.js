// CubaPOS landing page behavior.
// - Fetch latest GitHub release and fill #release.
// - Refresh download href, label and size from the release asset when available.
// - On failure keep static download href/label/size and keep #release hidden.
// - Never remove #download-note.
// - Open the target guide disclosure on load and hashchange for deep links.

const RELEASE_API = "https://api.github.com/repos/cubapos/cubapos.github.io/releases/latest";

function formatReleaseDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
  } catch (_e) {
    return "";
  }
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const mb = bytes / (1024 * 1024);
  const rounded = Math.round(mb * 10) / 10;
  const label = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return label + " MB";
}

async function loadRelease() {
  const el = document.getElementById("release");
  const sizeEl = document.getElementById("download-size");
  const dlEl = document.getElementById("download");
  const labelEl = document.getElementById("download-label");
  try {
    const res = await fetch(RELEASE_API, {
      headers: { "Accept": "application/vnd.github+json" }
    });
    if (!res.ok) return;
    const data = await res.json();

    const tag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
    const version = tag ? tag.replace(/^v/i, "") : "";

    if (Array.isArray(data.assets)) {
      const versioned = version
        ? data.assets.find((a) => a && a.name === "CubaPOS-" + version + ".apk")
        : null;
      const legacy = data.assets.find((a) => a && a.name === "CubaPOS.apk");
      const apk = versioned || legacy;

      if (sizeEl && apk && Number.isFinite(apk.size) && apk.size > 0) {
        const label = formatSize(apk.size);
        if (label) sizeEl.textContent = label;
      }

      if (dlEl && versioned && typeof versioned.browser_download_url === "string" && versioned.browser_download_url) {
        dlEl.href = versioned.browser_download_url;
      }
    }

    if (labelEl && version) {
      labelEl.textContent = "Descargar CubaPOS " + version + " (APK)";
    }

    if (!el) return;
    if (!version) return;
    const date = formatReleaseDate(data.published_at);
    el.textContent = date ? `Versión ${version} · publicada el ${date}` : `Versión ${version}`;
    el.hidden = false;
  } catch (_e) {
    // Keep static download href/label/size and #release hidden on any failure.
  }
}

function openDisclosureForHash() {
  const hash = window.location.hash;
  if (!hash || hash.length < 2) return;
  let target;
  try {
    target = document.querySelector(hash);
  } catch (_e) {
    return;
  }
  if (!target) return;
  const details = target.tagName === "DETAILS" ? target : target.closest("details");
  if (!details) return;
  details.open = true;
  target.scrollIntoView();
}

function start() {
  loadRelease();
  openDisclosureForHash();
  window.addEventListener("hashchange", openDisclosureForHash);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
