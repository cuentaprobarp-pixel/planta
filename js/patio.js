const STORAGE_KEY = "patio_minerales_5x4_v2";
const FILAS = ["E", "D", "C", "B", "A"];
const COLS = [1, 2, 3, 4];
const COORDS = ["A", "B", "C", "D", "E"].flatMap(f => COLS.map(c => `${f}-0${c}`));

const ESTADO_LABEL = {
  Libre: "LIBRE",
  "Recepción": "RECEPCIÓN",
  Lab: "LONA AZUL / LAB",
  Despacho: "DESPACHO"
};

const DEMO_DATA = {
  "A-01": { lote: "Franke", ley: "1.42", cupo: 3.0, fechaIngreso: "2026-12-10", peso: 1.80, bolsas: 36, lona: "Lona Azul", estado: "Despacho", opRecepcion: "J. Perez", opEntrega: "R. Tapia", mineral: "Muestra Planta" },
  "A-02": { lote: "Aguilucho", ley: "1.18", cupo: 3.0, fechaIngreso: "2026-12-12", peso: 1.44, bolsas: 32, lona: "Lona Azul", estado: "Lab", opRecepcion: "M. Rojas", opEntrega: "-", mineral: "Bajo Lona Azul" },
  "B-01": { lote: "Altamira", ley: "0.95", cupo: 3.5, fechaIngreso: "2026-12-13", peso: 2.10, bolsas: 42, lona: "Lona Azul", estado: "Recepción", opRecepcion: "C. Soto", opEntrega: "-", mineral: "Control Ingreso" },
  "B-02": { lote: "Barreal seco", ley: "1.60", cupo: 3.0, fechaIngreso: "2026-12-14", peso: 1.25, bolsas: 25, lona: "Lona Azul", estado: "Lab", opRecepcion: "J. Perez", opEntrega: "-", mineral: "Muestreo Seco" },
  "C-01": { lote: "Tailandia", ley: "1.05", cupo: 4.0, fechaIngreso: "2026-12-15", peso: 2.60, bolsas: 52, lona: "Lona Azul", estado: "Recepción", opRecepcion: "M. Rojas", opEntrega: "-", mineral: "Acopio Lona Azul" }
};

let selectedBay = "A-01";
let db = loadDB();

function emptyBay() {
  return {
    lote: "",
    ley: "",
    cupo: 3.0,
    fechaIngreso: "",
    peso: 0,
    bolsas: 0,
    lona: "Lona Azul",
    estado: "Libre",
    opRecepcion: "-",
    opEntrega: "-",
    mineral: ""
  };
}

function buildDefaultDB() {
  const data = {};
  COORDS.forEach(c => {
    data[c] = DEMO_DATA[c] ? { ...DEMO_DATA[c] } : emptyBay();
  });
  return data;
}

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("patio_minerales_5x4_v1");
    if (!raw) return buildDefaultDB();
    const parsed = JSON.parse(raw);
    COORDS.forEach(c => {
      parsed[c] = { ...emptyBay(), ...(parsed[c] || {}), lona: "Lona Azul" };
    });
    return parsed;
  } catch (err) {
    return buildDefaultDB();
  }
}

function persistDB() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn("No se pudo guardar en localStorage:", err);
  }
}

function calcAvgKgPerBag(pesoT, bolsas) {
  const p = Number(pesoT) || 0;
  const b = parseInt(bolsas, 10) || 0;
  if (b <= 0 || p <= 0) return null;
  return (p * 1000) / b;
}

function render() {
  let ocupadas = 0;
  let tonelaje = 0;
  let cupoTotal = 0;
  let totalBolsas = 0;
  let pesoConBolsas = 0;

  COORDS.forEach(c => {
    const info = db[c];
    cupoTotal += Number(info.cupo) || 0;
    const p = Number(info.peso) || 0;
    const b = parseInt(info.bolsas, 10) || 0;
    if (info.estado !== "Libre") {
      ocupadas++;
      tonelaje += p;
    }
    if (b > 0 && p > 0) {
      totalBolsas += b;
      pesoConBolsas += p;
    }
  });

  const promGlobalKg = totalBolsas > 0 ? (pesoConBolsas * 1000) / totalBolsas : null;

  document.getElementById("kpis").innerHTML = `
    <div class="kpi">
      <div class="kpi-label">Bahías Ocupadas</div>
      <div class="kpi-val">${ocupadas} / ${COORDS.length}</div>
      <div class="kpi-sub">${COORDS.length - ocupadas} libres</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Peso / Cupo Total</div>
      <div class="kpi-val">${tonelaje.toFixed(2)} / ${cupoTotal.toFixed(1)} t</div>
      <div class="kpi-sub">Capacidad usada: ${cupoTotal > 0 ? ((tonelaje / cupoTotal) * 100).toFixed(0) : 0}%</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Bolsas</div>
      <div class="kpi-val">${totalBolsas}</div>
      <div class="kpi-sub">Con lona azul estándar</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Promedio Peso / Bolsa</div>
      <div class="kpi-val">${promGlobalKg !== null ? promGlobalKg.toFixed(1) + " kg" : "-"}</div>
      <div class="kpi-sub">${promGlobalKg !== null ? (promGlobalKg / 1000).toFixed(4) + " t/bolsa" : "Sin bolsas registradas"}</div>
    </div>
  `;

  const gridEl = document.getElementById("grid");
  gridEl.innerHTML = "";
  FILAS.forEach(f => {
    COLS.forEach(col => {
      const coord = `${f}-0${col}`;
      const info = db[coord];
      const peso = Number(info.peso) || 0;
      const cupo = Number(info.cupo) || 3.0;
      const bolsas = parseInt(info.bolsas, 10) || 0;
      const avgKg = calcAvgKgPerBag(peso, bolsas);
      const overCupo = info.estado !== "Libre" && peso > cupo;

      const div = document.createElement("div");
      div.className = `bay st-${info.estado} ${selectedBay === coord ? "active" : ""} ${overCupo ? "over-cupo" : ""}`;
      div.onclick = () => selectBay(coord);

      const metaHtml = info.estado !== "Libre"
        ? `
          <div><strong>Ley:</strong> ${info.ley ? info.ley + " % Cu" : "-"}</div>
          <div><strong>Peso:</strong> ${peso.toFixed(2)} / ${cupo.toFixed(1)} t cupo ${overCupo ? '<span class="cupo-alert">(EXCEDE)</span>' : ""}</div>
          <div><strong>Bolsas:</strong> ${bolsas} • <strong>Prom:</strong> ${avgKg !== null ? avgKg.toFixed(1) + " kg" : "-"}</div>
          <div><strong>Ingreso:</strong> ${info.fechaIngreso || "-"}</div>
          <div><strong>Rec:</strong> ${info.opRecepcion || "-"} | <strong>Ent:</strong> ${info.opEntrega || "-"}</div>
        `
        : `
          <div><strong>Cupo:</strong> ${cupo.toFixed(1)} t • Lona Azul</div>
          <div>Disponible para asignar lote</div>
        `;

      div.innerHTML = `
        <div>
          <div class="bay-top">
            <span>${coord}</span>
            <span>${ESTADO_LABEL[info.estado] || info.estado}</span>
          </div>
          <div class="bay-lote">${info.lote || "LIBRE"}</div>
          <div class="bay-min">${info.mineral || (info.estado !== "Libre" ? "Lona Azul" : "Sin lote")}</div>
        </div>
        <div class="bay-meta">${metaHtml}</div>
      `;
      gridEl.appendChild(div);
    });
  });

  const tbody = document.getElementById("tableBody");
  tbody.innerHTML = COORDS.map(c => {
    const i = db[c];
    const avgKg = calcAvgKgPerBag(i.peso, i.bolsas);
    return `<tr>
      <td><strong>${c}</strong></td>
      <td><strong>${i.lote || "-"}</strong></td>
      <td>${i.ley ? i.ley + " %" : "-"}</td>
      <td>${i.estado}</td>
      <td>${i.fechaIngreso || "-"}</td>
      <td>${Number(i.peso).toFixed(2)}</td>
      <td>${Number(i.cupo).toFixed(1)}</td>
      <td>${i.bolsas}</td>
      <td>${avgKg !== null ? avgKg.toFixed(1) + " kg" : "-"}</td>
      <td>${i.opRecepcion || "-"}</td>
      <td>${i.opEntrega || "-"}</td>
    </tr>`;
  }).join("");

  updateForm();
}

function selectBay(coord) {
  selectedBay = coord;
  render();
}

function refreshLiveAvg() {
  const peso = parseFloat(document.getElementById("fPeso").value) || 0;
  const bolsas = parseInt(document.getElementById("fBolsas").value, 10) || 0;
  const avgKg = calcAvgKgPerBag(peso, bolsas);
  const box = document.getElementById("liveAvgBox");
  if (avgKg !== null) {
    box.innerHTML = `<strong>Promedio calculado por bolsa:</strong> ${avgKg.toFixed(2)} kg/bolsa (${(avgKg / 1000).toFixed(4)} t/bolsa) en ${bolsas} bolsas.`;
  } else {
    box.innerHTML = `<strong>Promedio por bolsa:</strong> Ingresa peso (&gt; 0) y cantidad de bolsas (&gt; 0) para calcular.`;
  }
}

function updateForm() {
  const info = db[selectedBay];
  document.getElementById("panelTitle").textContent = `Ficha de Bahía ${selectedBay}`;
  document.getElementById("fLote").value = info.lote || "";
  document.getElementById("fLey").value = info.ley || "";
  const cupoEl = document.getElementById("fCupo"); if (cupoEl) cupoEl.value = info.cupo ?? 3.0;
  document.getElementById("fFechaIngreso").value = info.fechaIngreso || new Date().toISOString().slice(0, 10);
  document.getElementById("fEstado").value = info.estado || "Libre";
  document.getElementById("fPeso").value = info.peso ?? 0;
  document.getElementById("fBolsas").value = info.bolsas ?? 0;
  document.getElementById("fOpRecepcion").value = info.opRecepcion === "-" ? "" : (info.opRecepcion || "");
  document.getElementById("fOpEntrega").value = info.opEntrega === "-" ? "" : (info.opEntrega || "");
  document.getElementById("fMineral").value = info.mineral || "";
  const lonaEl = document.getElementById("fLona"); if (lonaEl) lonaEl.value = "Lona Azul";
  refreshLiveAvg();
}

function saveBay(e) {
  e.preventDefault();
  const lote = document.getElementById("fLote").value.trim();
  const estadoSel = document.getElementById("fEstado").value;
  const estadoFinal = !lote ? "Libre" : (estadoSel === "Libre" ? "Recepción" : estadoSel);

  db[selectedBay] = {
    lote,
    ley: document.getElementById("fLey").value.trim(),
    cupo: Math.max(0.1, parseFloat(document.getElementById("fCupo")?.value) || db[selectedBay]?.cupo || 3.0),
    fechaIngreso: document.getElementById("fFechaIngreso").value || "",
    peso: Math.max(0, parseFloat(document.getElementById("fPeso").value) || 0),
    bolsas: Math.max(0, parseInt(document.getElementById("fBolsas").value, 10) || 0),
    lona: "Lona Azul",
    estado: estadoFinal,
    opRecepcion: document.getElementById("fOpRecepcion").value.trim() || "-",
    opEntrega: document.getElementById("fOpEntrega").value.trim() || "-",
    mineral: document.getElementById("fMineral").value.trim()
  };
  persistDB();
  render();
}

function clearBay() {
  const cupoActual = db[selectedBay]?.cupo ?? 3.0;
  db[selectedBay] = { ...emptyBay(), cupo: cupoActual };
  persistDB();
  render();
}

function resetDemo() {
  if (!confirm("¿Restaurar los lotes de ejemplo (Franke, Aguilucho, Altamira, Barreal seco, Tailandia)?")) return;
  db = buildDefaultDB();
  persistDB();
  render();
}

function exportCSV() {
  const headers = [
    "Bahia", "Lote", "Ley_Cu_pct", "Estado", "Fecha_Ingreso", "Peso_t", "Cupo_t",
    "Bolsas", "Promedio_Bolsa_kg", "Operador_Recepcion", "Operador_Entrega", "Mineral"
  ];
  const rows = COORDS.map(c => {
    const i = db[c];
    const avgKg = calcAvgKgPerBag(i.peso, i.bolsas);
    return [
      c, i.lote, i.ley, i.estado, i.fechaIngreso, i.peso, i.cupo,
      i.bolsas, avgKg !== null ? avgKg.toFixed(2) : "",
      i.opRecepcion, i.opEntrega, i.mineral
    ].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
  });
  downloadFile([headers.join(","), ...rows].join("\n"), "inventario_patio_5x4.csv", "text/csv;charset=utf-8;");
}

function exportJSON() {
  downloadFile(JSON.stringify(db, null, 2), "respaldo_patio_5x4.json", "application/json");
}

function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const imported = JSON.parse(ev.target.result);
      COORDS.forEach(c => {
        if (imported[c]) db[c] = { ...emptyBay(), ...imported[c], lona: "Lona Azul" };
      });
      persistDB();
      render();
      alert("Respaldo cargado correctamente.");
    } catch (err) {
      alert("El archivo JSON no es válido.");
    }
  };
  reader.readAsText(file);
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

document.addEventListener("DOMContentLoaded", render);
