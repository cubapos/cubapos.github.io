// Configuración de la página pública.
//
// Dos reglas para quien edite este archivo:
//   1. `downloadUrl` apunta al APK publicado; el botón se muestra como acción
//      principal. Si se vacía, `markDownloadUnavailable()` lo devuelve al look
//      de no disponible en vez de dejar un enlace que termine en 404.
//   2. Un campo de `contact` no vacío se dibuja; un campo vacío no se dibuja.
//      `phone` se convierte en un enlace `tel:`; los demás campos son texto.
//      Si todos los campos están vacíos, no se dibuja ninguno.
const CONFIG = {
  downloadUrl:
    "https://github.com/cubapos/cubapos.github.io/releases/latest/download/CubaPOS.apk",

  contact: {
    businessName: "",
    whatsapp: "58549801",
    email: "",
    address: "",
    hours: "",
  },
};

const CONTACT_LABELS = {
  businessName: "Negocio",
  whatsapp: "WhatsApp",
  email: "Correo",
  address: "Dirección",
  hours: "Horario",
};

function enableDownload(url) {
  const button = document.getElementById("download");
  if (!button) return;

  const link = document.createElement("a");
  link.className = button.className;
  // El estado de no disponible no se hereda: el ancla nueva sí funciona.
  link.classList.remove("is-unavailable");
  link.id = button.id;
  link.href = url;
  link.textContent = "Descargar CubaPOS";
  link.setAttribute("download", "");
  link.removeAttribute("disabled");
  link.removeAttribute("aria-describedby");
  button.replaceWith(link);

  const note = document.getElementById("download-note");
  if (note) note.remove();
}

// Sin archivo firmado el botón se marca como no disponible. El estilo de
// espera vive en esa clase, no en la regla base, para que habilitarlo lo
// devuelva a su aspecto de acción principal sin tocar el CSS.
function markDownloadUnavailable() {
  const button = document.getElementById("download");
  if (!button) return;

  button.classList.add("is-unavailable");

  const note = document.getElementById("download-note");
  if (note) button.setAttribute("aria-describedby", "download-note");
}

function telephoneHref(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith("tel:")) return trimmed;
  if (trimmed.startsWith("+")) return `tel:${trimmed}`;
  return `tel:+53${trimmed}`;
}

function whatsappHref(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith("https://wa.me/")) return trimmed;
  if (trimmed.startsWith("wa.me/")) return `https://${trimmed}`;
  const digits = trimmed.replace(/[\s-]/g, "").replace(/^\+/, "");
  const full = digits.length === 8 ? `53${digits}` : digits;
  return `https://wa.me/${full}`;
}

function renderContact(contact) {
  const section = document.getElementById("contacto");
  const list = document.getElementById("contact-list");
  if (!section || !list) return;

  const rows = [];
  for (const [key, label] of Object.entries(CONTACT_LABELS)) {
    const value = contact[key];
    if (typeof value !== "string" || value.trim() === "") continue;

    const trimmed = value.trim();
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;

    if (key === "phone") {
      const link = document.createElement("a");
      link.href = telephoneHref(trimmed);
      link.textContent = trimmed;
      detail.append(link);
    } else if (key === "whatsapp") {
      const link = document.createElement("a");
      link.href = whatsappHref(trimmed);
      link.textContent = trimmed;
      detail.append(link);
    } else {
      detail.textContent = trimmed;
    }

    row.append(term, detail);
    rows.push(row);
  }

  if (rows.length === 0) return;
  list.append(...rows);
  section.hidden = false;
}

// Versión publicada del APK. Solo se lee la release "latest" de GitHub; no se
// envían credenciales ni cookies, y no se toca ningún endpoint propio.
const RELEASE_API =
  "https://api.github.com/repos/cubapos/cubapos.github.io/releases/latest";
const RELEASE_CACHE_KEY = "cubapos-site-release-v1";
const RELEASE_TTL_MS = 10 * 60 * 1000;

function readReleaseCache() {
  try {
    if (typeof sessionStorage === "undefined") return null;
    const raw = sessionStorage.getItem(RELEASE_CACHE_KEY);
    if (typeof raw !== "string" || raw === "") return null;
    const data = JSON.parse(raw);
    if (data === null || typeof data !== "object") return null;
    if (typeof data.savedAt !== "number" || !Number.isFinite(data.savedAt)) return null;
    if (typeof data.tag !== "string" || data.tag.trim() === "") return null;
    if (typeof data.dateText !== "string" || data.dateText.trim() === "") return null;
    return { savedAt: data.savedAt, tag: data.tag, dateText: data.dateText };
  } catch {
    return null;
  }
}

function writeReleaseCache(value) {
  try {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify(value));
  } catch {
    // Sin almacenamiento disponible: la página sigue funcionando.
  }
}

function isFreshReleaseCache(entry) {
  return entry !== null && Date.now() - entry.savedAt < RELEASE_TTL_MS;
}

function formatReleaseDate(publishedAt) {
  if (typeof publishedAt !== "string" || publishedAt.trim() === "") return null;
  const date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("es-CU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return null;
  }
}

function parseRelease(payload) {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return null;
  const tag = payload.tag_name;
  const dateText = formatReleaseDate(payload.published_at);
  if (typeof tag !== "string") return null;
  const trimmed = tag.trim();
  if (trimmed === "" || trimmed.length > 64 || !/^[A-Za-z0-9._+-]+$/.test(trimmed)) return null;
  if (dateText === null) return null;
  return { tag: trimmed, dateText };
}

function renderRelease(info) {
  const el = document.getElementById("release");
  if (!el || !info) return;
  el.textContent = "Versión " + info.tag + " · publicada el " + info.dateText;
  el.hidden = false;
}

async function loadRelease() {
  const cached = readReleaseCache();
  if (isFreshReleaseCache(cached)) {
    renderRelease(cached);
    return;
  }

  if (typeof fetch !== "function") return;

  try {
    const response = await fetch(RELEASE_API, {
      cache: "no-store",
      credentials: "omit",
    });
    if (!response || !response.ok) throw new Error("http");
    const payload = await response.json();
    const info = parseRelease(payload);
    if (!info) throw new Error("payload");
    const entry = { savedAt: Date.now(), tag: info.tag, dateText: info.dateText };
    writeReleaseCache(entry);
    renderRelease(info);
  } catch {
    const fallback = readReleaseCache();
    if (isFreshReleaseCache(fallback)) {
      renderRelease(fallback);
    }
    // Sin dato confiable: el elemento queda oculto y la descarga no cambia.
  }
}

function init() {
  if (typeof CONFIG.downloadUrl === "string" && CONFIG.downloadUrl.trim() !== "") {
    enableDownload(CONFIG.downloadUrl.trim());
  } else {
    markDownloadUnavailable();
  }
  renderContact(CONFIG.contact || {});
  void loadRelease();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
