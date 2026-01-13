
const KEY = "starbake_stock_app_v1";

let items = load() ?? null;
if (!items) {
  // first run: load from embedded spreadsheet data
  items = structuredClone(window.__INITIAL_DATA__ || []);
  persist(false);
}

const els = {
  list: document.getElementById("list"),
  search: document.getElementById("search"),
  filterDay: document.getElementById("filterDay"),
  addBtn: document.getElementById("addBtn"),
  saveBtn: document.getElementById("saveBtn"),
  csvFile: document.getElementById("csvFile"),
  exportBtn: document.getElementById("exportBtn"),
  resetBtn: document.getElementById("resetBtn"),
  reloadBtn: document.getElementById("reloadBtn"),
  addHomeBtn: document.getElementById("addHomeBtn"),
  countPill: document.getElementById("countPill"),
};

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
function persist(toastIt=true) {
  localStorage.setItem(KEY, JSON.stringify(items));
  if (toastIt) toast("Saved ✅");
}
function toast(msg) {
  const d = document.createElement("div");
  d.textContent = msg;
  Object.assign(d.style, {
    position:"fixed", left:"50%", transform:"translateX(-50%)",
    bottom:"74px", background:"#111", color:"#fff", padding:"10px 12px",
    borderRadius:"12px", fontSize:"14px", zIndex:9999
  });
  document.body.appendChild(d);
  setTimeout(()=>d.remove(), 1200);
}
function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&","&amp;").replaceAll("<","&lt;")
    .replaceAll(">","&gt;").replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function uid() {
  // crypto.randomUUID not available in some older Safari versions
  return (crypto?.randomUUID?.() ?? ("id_" + Math.random().toString(16).slice(2) + Date.now().toString(16)));
}

function normalize(s){ return String(s ?? "").trim().toLowerCase(); }
function hasValue(x){ return String(x ?? "").trim().length > 0; }

function addItem() {
  items.unshift({
    id: uid(),
    section: "",
    category: "",
    product: "New product",
    total_available: "",
    mon_order: "",
    mon_order_placed: "",
    mon_collection: "",
    wed_order: "",
    wed_order_placed: "",
    wed_collection: "",
    notes: ""
  });
  render();
}

function removeItem(id) {
  items = items.filter(x => x.id !== id);
  persist();
  render();
}

function setField(id, field, value) {
  const it = items.find(x => x.id === id);
  if (!it) return;
  it[field] = value;
}

function groupItems(list) {
  // group by section then category
  const map = new Map();
  for (const it of list) {
    const sec = (it.section || "").trim();
    const cat = (it.category || "").trim();
    if (!map.has(sec)) map.set(sec, new Map());
    const secMap = map.get(sec);
    if (!secMap.has(cat)) secMap.set(cat, []);
    secMap.get(cat).push(it);
  }
  return map;
}

function passesFilters(it) {
  const q = normalize(els.search.value);
  const day = els.filterDay.value;

  const text = normalize([it.section, it.category, it.product, it.notes].join(" "));
  const matchesText = q ? text.includes(q) : true;

  const matchesDay =
    day === "all" ? true :
    day === "mon" ? hasValue(it.mon_order) :
    day === "wed" ? hasValue(it.wed_order) : true;

  return matchesText && matchesDay;
}

function render() {
  const filtered = items.filter(passesFilters);
  els.countPill.textContent = `${filtered.length} items`;

  const grouped = groupItems(filtered);

  els.list.innerHTML = "";

  for (const [sec, cats] of grouped.entries()) {
    const secDiv = document.createElement("div");
    secDiv.className = "group";

    if (sec) {
      const h3 = document.createElement("h3");
      h3.textContent = sec;
      secDiv.appendChild(h3);
    }

    for (const [cat, arr] of cats.entries()) {
      if (cat) {
        const h4 = document.createElement("h4");
        h4.textContent = cat;
        secDiv.appendChild(h4);
      }

      const grid = document.createElement("div");
      grid.className = "grid";

      arr.forEach(it => {
        const card = document.createElement("div");
        card.className = "card";

        card.innerHTML = `
          <div class="row" style="justify-content:space-between;">
            <div style="font-weight:800;">${escapeHtml(it.product)}</div>
            <button class="danger" data-remove="1">Delete</button>
          </div>

          <div class="row" style="margin-top:8px;">
            <input data-k="section" placeholder="Section" value="${escapeHtml(it.section)}" style="flex:1; min-width:180px;" />
            <input data-k="category" placeholder="Category" value="${escapeHtml(it.category)}" style="flex:1; min-width:180px;" />
          </div>

          <div class="row" style="margin-top:8px;">
            <input data-k="total_available" placeholder="Total Available" value="${escapeHtml(it.total_available)}" style="flex:1; min-width:180px;" />
          </div>

          <div class="row" style="margin-top:10px;">
            <span class="tag">MON</span>
            <input data-k="mon_order" placeholder="Order values" value="${escapeHtml(it.mon_order)}" style="flex:1; min-width:160px;" />
            <input data-k="mon_order_placed" placeholder="Order placed (YYYY-MM-DD)" value="${escapeHtml(it.mon_order_placed)}" style="flex:1; min-width:180px;" />
            <input data-k="mon_collection" placeholder="Collection/drop (YYYY-MM-DD)" value="${escapeHtml(it.mon_collection)}" style="flex:1; min-width:200px;" />
          </div>

          <div class="row" style="margin-top:10px;">
            <span class="tag">WED</span>
            <input data-k="wed_order" placeholder="Order values" value="${escapeHtml(it.wed_order)}" style="flex:1; min-width:160px;" />
            <input data-k="wed_order_placed" placeholder="Order placed (YYYY-MM-DD)" value="${escapeHtml(it.wed_order_placed)}" style="flex:1; min-width:180px;" />
            <input data-k="wed_collection" placeholder="Collection/drop (YYYY-MM-DD)" value="${escapeHtml(it.wed_collection)}" style="flex:1; min-width:200px;" />
          </div>

          <textarea data-k="notes" rows="2" placeholder="Notes" style="width:100%; margin-top:10px;">${escapeHtml(it.notes)}</textarea>

          <div class="muted" style="margin-top:8px;">
            Tip: Use search + filter at the top to find items fast.
          </div>
        `;

        card.querySelectorAll("[data-k]").forEach(el => {
          el.addEventListener("input", () => {
            const k = el.getAttribute("data-k");
            setField(it.id, k, el.value);
          });
        });

        card.querySelector("[data-remove]").addEventListener("click", () => {
          if (confirm(`Delete "${it.product}"?`)) removeItem(it.id);
        });

        grid.appendChild(card);
      });

      secDiv.appendChild(grid);
    }

    els.list.appendChild(secDiv);
  }
}

function exportCSV() {
  const header = ["section","category","product","total_available","mon_order","mon_order_placed","mon_collection","wed_order","wed_order_placed","wed_collection","notes"];
  const rows = items.map(it => header.map(h => String(it[h] ?? "").replaceAll("\n"," ")));
  const csv = [header.join(","), ...rows.map(r => r.map(csvEscape).join(","))].join("\n");

  const blob = new Blob([csv], {type:"text/csv"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "starbake_stock.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(v) {
  const s = String(v ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replaceAll('"','""')}"`;
  return s;
}

function parseCSVLine(line) {
  const res = [];
  let cur = "", inQ = false;
  for (let i=0;i<line.length;i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i+1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === ',' && !inQ) { res.push(cur); cur = ""; }
    else cur += ch;
  }
  res.push(cur);
  return res;
}

function importCSV(file) {
  const reader = new FileReader();
  reader.onload = () => {
    const text = String(reader.result || "");
    const lines = text.split(/\r?\n/).filter(x=>x.trim().length);
    if (lines.length < 2) return alert("CSV looks empty.");
    const hdr = lines[0].split(",").map(x=>x.trim());
    const required = ["section","category","product","total_available","mon_order","mon_order_placed","mon_collection","wed_order","wed_order_placed","wed_collection","notes"];
    const idx = (n) => hdr.indexOf(n);
    if (!required.every(r => idx(r) >= 0)) {
      return alert("CSV columns must be:\n" + required.join(","));
    }
    const out = [];
    for (let i=1;i<lines.length;i++) {
      const row = parseCSVLine(lines[i]);
      const obj = { id: uid() };
      required.forEach(k => obj[k] = row[idx(k)] ?? "");
      out.push(obj);
    }
    items = out;
    persist();
    render();
    toast("Imported ✅");
  };
  reader.readAsText(file);
}

function reloadOriginal() {
  if (!confirm("Reload the original spreadsheet data? This will overwrite current edits on this device.")) return;
  items = structuredClone(window.__INITIAL_DATA__ || []);
  persist();
  render();
  toast("Reloaded ✅");
}

// events
els.addBtn.addEventListener("click", addItem);
els.saveBtn.addEventListener("click", () => persist(true));
els.search.addEventListener("input", render);
els.filterDay.addEventListener("change", render);

els.exportBtn.addEventListener("click", exportCSV);
els.csvFile.addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (f) importCSV(f);
});

els.resetBtn.addEventListener("click", () => {
  if (confirm("Reset all data on this device?")) {
    items = [];
    persist();
    render();
    toast("Reset ✅");
  }
});

els.reloadBtn.addEventListener("click", reloadOriginal);

els.addHomeBtn.addEventListener("click", () => {
  alert("On iPhone:\n1) Open this app link in Safari\n2) Tap Share (square+arrow)\n3) Add to Home Screen\n\nTip: Host the folder for free on GitHub Pages / Cloudflare Pages / Netlify.");
});

render();
