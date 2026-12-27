const COL_STORAGE_KEY = "columnas_franke_v1";
const COL_IDS = Array.from({ length: 8 }, (_, i) => `COL-0${i + 1}`);

const COL_DEMO = {
  "COL-01": { lote: "Franke", estado: "Riego", diaActual: 18, diaTotal: 60, tasa: 10.0, peso: 450, operador: "J. Perez", obs: "Riego normal y uniforme" },
  "COL-02": { lote: "Aguilucho", estado: "Riego", diaActual: 32, diaTotal: 60, tasa: 8.5, peso: 420, operador: "M. Rojas", obs: "Control de pH dentro de rango" },
  "COL-03": { lote: "Altamira", estado: "Pausa", diaActual: 10, diaTotal: 60, tasa: 0.0, peso: 460, operador: "C. Soto", obs: "Mantención bomba dosificadora" },
  "COL-04": { lote: "Tailandia", estado: "Drenaje", diaActual: 58, diaTotal: 60, tasa: 0.0, peso: 440, operador: "R. Tapia", obs: "Etapa final de drenaje" }
};

let selectedCol = "COL-01";
let colDB = loadColDB();

function emptyCol() {
  return { lote: "", estado: "Disponible", diaActual: 0, diaTotal: 60, tasa: 0, peso: 0, operador: "-", obs: "" };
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
      parsed[id] = { ...emptyCol(), ...(parsed[id] || {}) };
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

function renderCols() {
  let enRiego = 0;
  let enPausa = 0;
  let enDrenaje = 0;
  let disponibles = 0;

  COL_IDS.forEach(id => {
    const st = colDB[id].estado;
    if (st === "Riego") enRiego++;
    else if (st === "Pausa") enPausa++;
    else if (st === "Drenaje") enDrenaje++;
    else disponibles++;
  });

  document.getElementById("colKpis").innerHTML = `
    <div class="kpi"><div class="kpi-label">En Riego</div><div class="kpi-val">${enRiego}</div><div class="kpi-sub">Operación activa</div></div>
    <div class="kpi"><div class="kpi-label">En Pausa</div><div class="kpi-val">${enPausa}</div><div class="kpi-sub">Reposo / Mantención</div></div>
    <div class="kpi"><div class="kpi-label">En Drenaje</div><div class="kpi-val">${enDrenaje}</div><div class="kpi-sub">Finalizando ciclo</div></div>
    <div class="kpi"><div class="kpi-label">Disponibles</div><div class="kpi-val">${disponibles}</div><div class="kpi-sub">Listas para carga</div></div>
  `;

  const grid = document.getElementById("colGrid");
  grid.innerHTML = "";
  COL_IDS.forEach(id => {
    const c = colDB[id];
    const pct = c.diaTotal > 0 ? Math.min(100, Math.round((c.diaActual / c.diaTotal) * 100)) : 0;

    const div = document.createElement("div");
    div.className = `col-card cst-${c.estado} ${selectedCol === id ? "active" : ""}`;
    div.onclick = () => { selectedCol = id; renderCols(); };

    div.innerHTML = `
      <div class="col-head">
        <span class="col-id">${id}</span>
        <span class="col-badge">${c.estado}</span>
      </div>
      <div style="font-weight:800; font-size:1rem;">${c.lote || "SIN LOTE"}</div>
      <div style="font-size:0.78rem; color:var(--muted); margin-top:4px;">
        Riego: <strong>${Number(c.tasa).toFixed(1)} L/h·m²</strong> • Carga: <strong>${c.peso} kg</strong>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div style="display:flex; justify-content:space-between; font-size:0.74rem; font-weight:700;">
        <span>Día ${c.diaActual} / ${c.diaTotal}</span>
        <span>${pct}%</span>
      </div>
      <div style="font-size:0.74rem; color:var(--muted); margin-top:6px;">
        Op: ${c.operador || "-"}
      </div>
    `;
    grid.appendChild(div);
  });

  updateColForm();
}

function updateColForm() {
  const c = colDB[selectedCol];
  document.getElementById("colPanelTitle").textContent = `Columna ${selectedCol}`;
  document.getElementById("cLote").value = c.lote || "";
  document.getElementById("cEstado").value = c.estado || "Disponible";
  document.getElementById("cDiaActual").value = c.diaActual ?? 0;
  document.getElementById("cDiaTotal").value = c.diaTotal ?? 60;
  document.getElementById("cTasa").value = c.tasa ?? 0;
  document.getElementById("cPeso").value = c.peso ?? 0;
  document.getElementById("cOperador").value = c.operador === "-" ? "" : (c.operador || "");
  document.getElementById("cObs").value = c.obs || "";
}

function saveCol(e) {
  e.preventDefault();
  colDB[selectedCol] = {
    lote: document.getElementById("cLote").value.trim(),
    estado: document.getElementById("cEstado").value,
    diaActual: Math.max(0, parseInt(document.getElementById("cDiaActual").value, 10) || 0),
    diaTotal: Math.max(1, parseInt(document.getElementById("cDiaTotal").value, 10) || 60),
    tasa: Math.max(0, parseFloat(document.getElementById("cTasa").value) || 0),
    peso: Math.max(0, parseFloat(document.getElementById("cPeso").value) || 0),
    operador: document.getElementById("cOperador").value.trim() || "-",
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
  if (!confirm("¿Restaurar los datos de ejemplo de las columnas?")) return;
  colDB = buildDefaultColDB();
  persistColDB();
  renderCols();
}

function exportColCSV() {
  const headers = ["Columna", "Lote", "Estado", "Dia_Actual", "Dia_Total", "Tasa_Riego_L_h_m2", "Peso_kg", "Operador", "Observaciones"];
  const rows = COL_IDS.map(id => {
    const c = colDB[id];
    return [id, c.lote, c.estado, c.diaActual, c.diaTotal, c.tasa, c.peso, c.operador, c.obs]
      .map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
  });
  const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "estado_columnas_franke.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

document.addEventListener("DOMContentLoaded", renderCols);
