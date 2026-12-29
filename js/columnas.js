const COL_STORAGE_KEY = "columnas_franke_24_v1";

const TOP_NUMS = [18, 19, 20, 21, 22, 23, 24];
const VERT_NUMS = Array.from({ length: 17 }, (_, i) => 17 - i); // 17..1
const ALL_NUMS = Array.from({ length: 24 }, (_, i) => i + 1); // 1..24

function formatColId(n) {
  return `C-A${String(n).padStart(2, "0")}`;
}

const COL_IDS = ALL_NUMS.map(formatColId);

const ESTADO_INFO = {
  fuera: { label: "Fuera de servicio", short: "FUERA" },
  sellar: { label: "Sellar", short: "SELLAR" },
  hidra: { label: "Prueba hidráulica", short: "HIDRÁULICA" },
  serv: { label: "En servicio", short: "EN SERVICIO" },
  disp: { label: "Disponible", short: "DISPONIBLE" },
  desc: { label: "Descargar columna", short: "DESCARGAR" }
};

const COL_DEMO = {
  "C-A01": { estado: "hidra", tasa: 10.0, fechaRiego: "2026-12-18", lote: "Franke", alimentacion: 4.0, obs: "Prueba en curso" },
  "C-A02": { estado: "sellar", tasa: 0.0, fechaRiego: "", lote: "Aguilucho", alimentacion: 0, obs: "Pendiente sellado base" },
  "C-A03": { estado: "fuera", tasa: 0.0, fechaRiego: "", lote: "-", alimentacion: 0, obs: "Mantención línea" },
  "C-A04": { estado: "desc", tasa: 0.0, fechaRiego: "2026-11-05", lote: "Altamira", alimentacion: 0, obs: "Lista para descarga" },
  "C-A18": { estado: "hidra", tasa: 8.5, fechaRiego: "2026-12-20", lote: "Tailandia", alimentacion: 10.0, obs: "Riego uniforme" }
};

let selectedCol = "C-A01";
let colDB = loadColDB();

function emptyCol() {
  return { estado: "disp", etiqueta: "", tasa: 0, fechaRiego: "", lote: "", alimentacion: 0, obs: "" };
}

function buildDefaultColDB() {
  const data = {};
  COL_IDS.forEach(id => {
    data[id] = COL_DEMO[id] ? { ...COL_DEMO[id] } : emptyCol();
  });
  return data;
}

function loadColDB() {
  try {
    const raw = localStorage.getItem(COL_STORAGE_KEY);
    if (!raw) return buildDefaultColDB();
    const parsed = JSON.parse(raw);
    COL_IDS.forEach(id => {
      const item = parsed[id] || {};
      if (item.estado === "servicio") item.estado = "serv";
      const st = ESTADO_INFO[item.estado] ? item.estado : "disp";
      parsed[id] = { ...emptyCol(), ...item, estado: st };
    });
    return parsed;
  } catch (err) {
    return buildDefaultColDB();
  }
}

function persistColDB() {
  try {
    localStorage.setItem(COL_STORAGE_KEY, JSON.stringify(colDB));
  } catch (err) {
    console.warn("No se pudo guardar en localStorage:", err);
  }
}

function createColCard(id, gridCol, gridRow) {
  const c = colDB[id];
  const stInfo = ESTADO_INFO[c.estado] || ESTADO_INFO.disp;

  const div = document.createElement("div");
  div.className = `col-card cst-${c.estado} ${selectedCol === id ? "active" : ""}`;
  div.style.gridColumn = String(gridCol);
  div.style.gridRow = String(gridRow);
  div.onclick = () => { selectedCol = id; renderCols(); };

  div.innerHTML = `
    <div>
      <div class="col-head">
        <span class="col-id">${id}</span>
        <span class="col-badge">${stInfo.short}</span>
      </div>
      <div class="col-lote">${c.lote || (c.estado === "disp" ? "SIN LOTE" : "-")}</div>
      ${c.etiqueta ? `<div class="col-tag-pill" title="${String(c.etiqueta).replace(/"/g, '&quot;')}">${c.etiqueta}</div>` : ""}
    </div>
    <div class="col-meta">
      <div><strong>Ácido:</strong> ${Number(c.alimentacion || 0).toFixed(1)} g/L</div>
      <div><strong>Tasa:</strong> ${Number(c.tasa).toFixed(1)} L/h·m²</div>
      <div><strong>Inicio:</strong> ${c.fechaRiego || "-"}</div>
      ${c.obs ? `<div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${c.obs.replace(/"/g, '&quot;')}"><strong>Obs:</strong> ${c.obs}</div>` : ""}
    </div>
  `;
  return div;
}

function renderCols() {
  const counts = { fuera: 0, sellar: 0, hidra: 0, serv: 0, disp: 0, desc: 0 };
  COL_IDS.forEach(id => {
    const st = colDB[id].estado;
    if (counts[st] !== undefined) counts[st]++;
  });

  const kpiEl = document.getElementById("colKpis"); if (kpiEl) kpiEl.innerHTML = `
    <div class="kpi"><div class="kpi-label">Fuera de servicio</div><div class="kpi-val">${counts.fuera}</div></div>
    <div class="kpi"><div class="kpi-label">Sellar</div><div class="kpi-val">${counts.sellar}</div></div>
    <div class="kpi"><div class="kpi-label">Prueba hidráulica</div><div class="kpi-val">${counts.hidra}</div></div>
    <div class="kpi"><div class="kpi-label">En servicio</div><div class="kpi-val">${counts.serv}</div></div>
    <div class="kpi"><div class="kpi-label">Disponible</div><div class="kpi-val">${counts.disp}</div></div>
    <div class="kpi"><div class="kpi-label">Descargar columna</div><div class="kpi-val">${counts.desc}</div></div>
  `;

  const lGrid = document.getElementById("colLGrid");
  lGrid.innerHTML = "";

  // Fila 1 (horizontal superior): C-A18 (col 1) -> C-A24 (col 7)
  TOP_NUMS.forEach((n, idx) => {
    lGrid.appendChild(createColCard(formatColId(n), idx + 1, 1));
  });

  // Columna 1 (vertical descendente): C-A17 (fila 2) -> C-A01 (fila 18)
  VERT_NUMS.forEach((n, idx) => {
    lGrid.appendChild(createColCard(formatColId(n), 1, idx + 2));
  });

  // Espacio central vacío para mantener visualmente clara la forma de L invertida
  const spacer = document.createElement("div");
  spacer.className = "col-l-spacer";
  spacer.innerHTML = "<strong>Planta Piloto de Franke — 24 Columnas</strong><span>Haz clic en cualquier celda (C-A01 a C-A24) para editar su estado, tasa de riego y fecha de inicio.</span>";
  lGrid.appendChild(spacer);

  const tbody = document.getElementById("colTableBody");
  tbody.innerHTML = COL_IDS.map(id => {
    const c = colDB[id];
    const stLabel = (ESTADO_INFO[c.estado] || ESTADO_INFO.disp).label;
    return `<tr>
      <td><strong>${id}</strong></td>
      <td>${stLabel}</td>
      <td>${c.lote || "-"}</td>
      <td>${c.etiqueta || "-"}</td>
      <td>${Number(c.alimentacion || 0).toFixed(1)}</td>
      <td>${Number(c.tasa).toFixed(1)}</td>
      <td>${c.fechaRiego || "-"}</td>
      <td>${c.obs || "-"}</td>
    </tr>`;
  }).join("");

  updateColForm();
}

function updateColForm() {
  const c = colDB[selectedCol];
  document.getElementById("colPanelTitle").textContent = `Columna ${selectedCol}`;
  const estEl = document.getElementById("cEstado"); if (estEl) estEl.value = c.estado || "disp";
  const etqEl = document.getElementById("cEtiqueta"); if (etqEl) etqEl.value = c.etiqueta || "";
  document.getElementById("cTasa").value = c.tasa ?? 0;
  document.getElementById("cFechaRiego").value = c.fechaRiego || "";
  document.getElementById("cLote").value = c.lote || "";
  document.getElementById("cAlimentacion").value = c.alimentacion ?? 0;
  document.getElementById("cObs").value = c.obs || "";
}

function saveCol(e) {
  e.preventDefault();
  colDB[selectedCol] = {
    estado: document.getElementById("cEstado")?.value || colDB[selectedCol]?.estado || "disp",
    etiqueta: document.getElementById("cEtiqueta")?.value.trim() ?? (colDB[selectedCol]?.etiqueta || ""),
    tasa: Math.max(0, parseFloat(document.getElementById("cTasa").value) || 0),
    fechaRiego: document.getElementById("cFechaRiego").value || "",
    lote: document.getElementById("cLote").value.trim(),
    alimentacion: Math.max(0, parseFloat(document.getElementById("cAlimentacion").value) || 0),
    obs: document.getElementById("cObs").value.trim()
  };
  persistColDB();
  renderCols();
}

function clearCol() {
  colDB[selectedCol] = emptyCol();
  persistColDB();
  renderCols();
}

function resetColDemo() {
  if (!confirm("¿Restaurar los datos de ejemplo de las 24 columnas?")) return;
  colDB = buildDefaultColDB();
  persistColDB();
  renderCols();
}

function exportColCSV() {
  const headers = ["Columna", "Estado", "Lote", "Acido_g_L", "Tasa_Riego_L_h_m2", "Fecha_Inicio_Riego", "Observaciones"];
  const rows = COL_IDS.map(id => {
    const c = colDB[id];
    const stLabel = (ESTADO_INFO[c.estado] || ESTADO_INFO.disp).label;
    return [id, stLabel, c.lote, c.etiqueta, c.alimentacion, c.tasa, c.fechaRiego, c.obs]
      .map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
  });
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "estado_columnas_franke_24.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

document.addEventListener("DOMContentLoaded", renderCols);
