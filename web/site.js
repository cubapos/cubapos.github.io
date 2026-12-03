// Configuración de la página pública.
//
// Dos reglas para quien edite este archivo:
//   1. `downloadUrl` está vacío mientras no exista el archivo firmado. Poner la
//      ruta del archivo es el único cambio necesario para habilitar el botón.
//      Mientras esté vacío, el botón sigue deshabilitado y no apunta a ningún
//      sitio: no hay enlaces que terminen en 404.
//   2. Los campos de `contact` están vacíos porque el dueño todavía no dio sus
//      datos. No se inventa ninguno. Un campo vacío no se dibuja; si todos lo
//      están, la sección entera permanece oculta.
const CONFIG = {
  downloadUrl: "",

  contact: {
    businessName: "",
    phone: "",
    email: "",
    address: "",
    hours: "",
  },
};

const CONTACT_LABELS = {
  businessName: "Negocio",
  phone: "Teléfono",
  email: "Correo",
  address: "Dirección",
  hours: "Horario",
};

function enableDownload(url) {
  const button = document.getElementById("download");
  if (!button) return;

  const link = document.createElement("a");
  link.className = button.className;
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

function renderContact(contact) {
  const section = document.getElementById("contacto");
  const list = document.getElementById("contact-list");
  if (!section || !list) return;

  const rows = [];
  for (const [key, label] of Object.entries(CONTACT_LABELS)) {
    const value = contact[key];
    if (typeof value !== "string" || value.trim() === "") continue;

    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value.trim();
    row.append(term, detail);
    rows.push(row);
  }

  if (rows.length === 0) return;
  list.append(...rows);
  section.hidden = false;
}

function init() {
  if (typeof CONFIG.downloadUrl === "string" && CONFIG.downloadUrl.trim() !== "") {
    enableDownload(CONFIG.downloadUrl.trim());
  }
  renderContact(CONFIG.contact || {});
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
