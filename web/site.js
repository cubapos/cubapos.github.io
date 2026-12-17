// CubaPOS landing page behavior.
// - Fetch latest GitHub release and fill #release.
// - Refresh download size from the release asset when available.
// - On failure keep #release hidden and keep the static download size.
// - Never remove #download-note.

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
  try {
    const res = await fetch(RELEASE_API, {
      headers: { "Accept": "application/vnd.github+json" }
    });
    if (!res.ok) return;
    const data = await res.json();

    if (sizeEl && Array.isArray(data.assets)) {
      const apk = data.assets.find((a) => a && a.name === "CubaPOS.apk");
      if (apk && Number.isFinite(apk.size) && apk.size > 0) {
        const label = formatSize(apk.size);
        if (label) sizeEl.textContent = label;
      }
    }

    if (!el) return;
    const tag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
    if (!tag) return;
    const date = formatReleaseDate(data.published_at);
    el.textContent = date ? `Versión ${tag} · publicada el ${date}` : `Versión ${tag}`;
    el.hidden = false;
  } catch (_e) {
    // Keep #release hidden and #download-size static on any failure.
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadRelease);
} else {
  loadRelease();
}
