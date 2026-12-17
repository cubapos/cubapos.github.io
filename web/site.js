// CubaPOS landing page behavior.
// - Fetch latest GitHub release and fill #release.
// - On failure keep #release hidden.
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

async function loadRelease() {
  const el = document.getElementById("release");
  if (!el) return;
  try {
    const res = await fetch(RELEASE_API, {
      headers: { "Accept": "application/vnd.github+json" }
    });
    if (!res.ok) return;
    const data = await res.json();
    const tag = typeof data.tag_name === "string" ? data.tag_name.trim() : "";
    if (!tag) return;
    const date = formatReleaseDate(data.published_at);
    el.textContent = date ? `Versión ${tag} · publicada el ${date}` : `Versión ${tag}`;
    el.hidden = false;
  } catch (_e) {
    // Keep #release hidden on any failure.
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadRelease);
} else {
  loadRelease();
}
