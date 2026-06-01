import { useState, useEffect } from "react";

const SUPABASE_URL = "https://xlqqwwtvzoflhbngbkmo.supabase.co";
const SUPABASE_KEY = "sb_publishable_1OMYuSkJsxL75_2ZJxcr-Q_dwylInHV";

async function api(path, opts = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      Prefer: opts.prefer || "return=representation",
      ...opts.headers,
    },
    ...opts,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}

export default function App() {
  const [view, setView] = useState("oggi");
  const [contenuti, setContenuti] = useState([]);
  const [completed, setCompleted] = useState(new Set());
  const [filter, setFilter] = useState("tutti");
  const [expanded, setExpanded] = useState(null);
  const [streak, setStreak] = useState(0);
  const [form, setForm] = useState({ titolo: "", contenuto: "", categoria: "mente", emoji: "🧘", tag: "", data_pubblicazione: new Date().toISOString().split("T")[0] });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const data = await api("contenuti?select=*&order=data_pubblicazione.desc");
      setContenuti(data);
      const saved = localStorage.getItem("vitale_completed");
      if (saved) setCompleted(new Set(JSON.parse(saved)));
      setStreak(parseInt(localStorage.getItem("vitale_streak") || "0"));
    } catch (e) {
      console.error(e);
    }
  }

  function handleComplete(id) {
    if (completed.has(id)) return;
    const next = new Set([...completed, id]);
    setCompleted(next);
    localStorage.setItem("vitale_completed", JSON.stringify([...next]));
    const s = streak + 1;
    setStreak(s);
    localStorage.setItem("vitale_streak", s);
  }

  async function handleSave() {
    if (!form.titolo || !form.contenuto) return;
    setSaving(true);
    try {
      await api("contenuti", { method: "POST", body: JSON.stringify(form) });
      setSaveMsg("ok");
      setForm({ titolo: "", contenuto: "", categoria: "mente", emoji: "🧘", tag: "", data_pubblicazione: new Date().toISOString().split("T")[0] });
      await loadData();
    } catch {
      setSaveMsg("err");
    }
    setSaving(false);
    setTimeout(() => setSaveMsg(""), 3000);
  }

  const today = contenuti[0];
  const archive = filter === "tutti" ? contenuti : contenuti.filter(c => c.categoria === filter);
  const mente = contenuti.filter(c => c.categoria === "mente");
  const corpo = contenuti.filter(c => c.categoria === "corpo");

  return (
    <div style={s.root}>
      <aside style={s.sidebar}>
        <div style={s.logo}><span style={{ color: "#c8b89a" }}>✦</span> Vitale</div>
        {[["oggi","◈","Oggi"],["archivio","◫","Archivio"],["profilo","◉","Profilo"],["admin","✎","Admin"]].map(([id, icon, label]) => (
          <button key={id} onClick={() => setView(id)} style={{ ...s.navBtn, ...(view === id ? s.navActive : {}) }}>
            <span>{icon}</span> {label}
          </button>
        ))}
        <div style={s.streakBox}>
          <div style={s.streakNum}>{streak}</div>
          <div style={s.streakLabel}>GIORNI STREAK 🔥</div>
        </div>
      </aside>

      <main style={s.main}>
        {/* OGGI */}
        {view === "oggi" && (
          <div style={s.page}>
            <div style={s.pageTitle}>Buongiorno 👋</div>
            {today ? (
              <div style={{ ...s.card, borderLeft: `4px solid ${today.categoria === "mente" ? "#2d7a5f" : "#7a4a2d"}`, background: today.categoria === "mente" ? "#e8f4f0" : "#f0ece8" }}>
                <div style={s.cardBadge}>{today.categoria === "mente" ? "Salute Mentale" : "Salute Fisica"}</div>
                <div style={s.cardEmoji}>{today.emoji}</div>
                <div style={s.cardTitle}>{today.titolo}</div>
                <div style={s.cardText}>{today.contenuto}</div>
                <button onClick={() => handleComplete(today.id)} disabled={completed.has(today.id)}
                  style={{ ...s.btn, background: completed.has(today.id) ? "#2d7a5f" : "transparent", color: completed.has(today.id) ? "#fff" : "#2d7a5f", border: "2px solid #2d7a5f" }}>
                  {completed.has(today.id) ? "✓ Completato" : "Segna come fatto"}
                </button>
              </div>
            ) : <div style={s.empty}>Nessun contenuto. Aggiungine uno dall'Admin!</div>}
          </div>
        )}

        {/* ARCHIVIO */}
        {view === "archivio" && (
          <div style={s.page}>
            <div style={s.pageTitle}>Archivio</div>
            <div style={s.filterRow}>
              {["tutti","mente","corpo"].map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{ ...s.filterBtn, background: filter === f ? "#1a1a1a" : "transparent", color: filter === f ? "#fff" : "#666" }}>
                  {f === "tutti" ? "Tutti" : f === "mente" ? "🧠 Mente" : "💪 Corpo"}
                </button>
              ))}
            </div>
            {archive.map(c => (
              <div key={c.id}>
                <div onClick={() => setExpanded(expanded === c.id ? null : c.id)} style={s.archiveItem}>
                  <span style={{ fontSize: 22 }}>{c.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={s.archiveTitle}>{c.titolo}</div>
                    <div style={s.archiveDate}>{c.data_pubblicazione}</div>
                  </div>
                  {completed.has(c.id) && <span style={{ color: "#2d7a5f", fontWeight: "bold" }}>✓</span>}
                  <span style={{ color: "#888", transform: expanded === c.id ? "rotate(180deg)" : "none", display: "inline-block" }}>▾</span>
                </div>
                {expanded === c.id && <div style={s.archiveBody}>{c.contenuto}</div>}
              </div>
            ))}
          </div>
        )}

        {/* PROFILO */}
        {view === "profilo" && (
          <div style={s.page}>
            <div style={s.pageTitle}>Profilo</div>
            <div style={s.statsGrid}>
              {[[completed.size,"Completati"],[contenuti.length,"Disponibili"],[mente.filter(c=>completed.has(c.id)).length,"Mente"],[corpo.filter(c=>completed.has(c.id)).length,"Corpo"]].map(([v,l],i) => (
                <div key={i} style={s.statCard}><div style={s.statVal}>{v}</div><div style={s.statLabel}>{l}</div></div>
              ))}
            </div>
            {mente.length > 0 && <div style={s.progRow}><div style={s.progMeta}><span>Salute Mentale</span><span>{mente.filter(c=>completed.has(c.id)).length}/{mente.length}</span></div><div style={s.progBar}><div style={{ ...s.progFill, width: `${Math.round(mente.filter(c=>completed.has(c.id)).length/mente.length*100)}%`, background: "#2d7a5f" }} /></div></div>}
            {corpo.length > 0 && <div style={s.progRow}><div style={s.progMeta}><span>Salute Fisica</span><span>{corpo.filter(c=>completed.has(c.id)).length}/{corpo.length}</span></div><div style={s.progBar}><div style={{ ...s.progFill, width: `${Math.round(corpo.filter(c=>completed.has(c.id)).length/corpo.length*100)}%`, background: "#7a4a2d" }} /></div></div>}
          </div>
        )}

        {/* ADMIN */}
        {view === "admin" && (
          <div style={s.page}>
            <div style={s.pageTitle}>Pannello Admin</div>
            {saveMsg === "ok" && <div style={s.alertOk}>✓ Contenuto salvato!</div>}
            {saveMsg === "err" && <div style={s.alertErr}>✗ Errore nel salvataggio.</div>}
            <div style={s.formBox}>
              {[["Titolo","titolo","text"],["Tag","tag","text"]].map(([label, field, type]) => (
                <div key={field} style={{ marginBottom: 12 }}>
                  <div style={s.formLabel}>{label.toUpperCase()}</div>
                  <input style={s.input} type={type} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} />
                </div>
              ))}
              <div style={{ marginBottom: 12 }}>
                <div style={s.formLabel}>CONTENUTO</div>
                <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" }} value={form.contenuto} onChange={e => setForm({ ...form, contenuto: e.target.value })} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <div>
                  <div style={s.formLabel}>CATEGORIA</div>
                  <select style={s.input} value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })}>
                    <option value="mente">Mente</option>
                    <option value="corpo">Corpo</option>
                  </select>
                </div>
                <div>
                  <div style={s.formLabel}>EMOJI</div>
                  <input style={s.input} value={form.emoji} onChange={e => setForm({ ...form, emoji: e.target.value })} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <div style={s.formLabel}>DATA</div>
                <input style={s.input} type="date" value={form.data_pubblicazione} onChange={e => setForm({ ...form, data_pubblicazione: e.target.value })} />
              </div>
              <button onClick={handleSave} disabled={saving} style={s.saveBtn}>
                {saving ? "Salvataggio..." : "Pubblica contenuto"}
              </button>
            </div>
            <div style={{ marginTop: 24 }}>
              <div style={s.sectionTitle}>PUBBLICATI ({contenuti.length})</div>
              {contenuti.map(c => (
                <div key={c.id} style={s.archiveItem}>
                  <span style={{ fontSize: 20 }}>{c.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={s.archiveTitle}>{c.titolo}</div>
                    <div style={s.archiveDate}>{c.data_pubblicazione} · {c.categoria}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const s = {
  root: { display: "flex", minHeight: "100vh", fontFamily: "Georgia, serif", background: "#f5f0eb" },
  sidebar: { width: 200, background: "#1a1a1a", color: "#fff", padding: "24px 16px", display: "flex", flexDirection: "column", gap: 4 },
  logo: { fontSize: 20, fontWeight: "bold", letterSpacing: 2, color: "#f5f0eb", padding: "0 8px 24px", display: "flex", gap: 8 },
  navBtn: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 8, border: "none", background: "transparent", color: "#888", cursor: "pointer", fontSize: 14, fontFamily: "Georgia, serif", textAlign: "left" },
  navActive: { background: "#333", color: "#f5f0eb" },
  streakBox: { marginTop: "auto", background: "#2a2a2a", borderRadius: 10, padding: 14, textAlign: "center" },
  streakNum: { fontSize: 32, fontWeight: "bold", color: "#c8b89a" },
  streakLabel: { fontSize: 10, color: "#888", letterSpacing: 1 },
  main: { flex: 1, overflowY: "auto" },
  page: { padding: "32px 40px", maxWidth: 700 },
  pageTitle: { fontSize: 28, fontWeight: "bold", marginBottom: 24, color: "#1a1a1a" },
  card: { borderRadius: 12, padding: 24, marginBottom: 20 },
  cardBadge: { fontSize: 11, fontWeight: "bold", letterSpacing: 1, marginBottom: 14, color: "#555" },
  cardEmoji: { fontSize: 40, marginBottom: 10 },
  cardTitle: { fontSize: 20, fontWeight: "bold", marginBottom: 8, color: "#1a1a1a" },
  cardText: { fontSize: 15, lineHeight: 1.7, color: "#333", marginBottom: 20 },
  btn: { padding: "10px 22px", borderRadius: 8, fontSize: 14, fontFamily: "Georgia, serif", fontWeight: "bold", cursor: "pointer" },
  empty: { color: "#888", fontSize: 15, padding: "40px 0", textAlign: "center" },
  filterRow: { display: "flex", gap: 8, marginBottom: 16 },
  filterBtn: { padding: "6px 14px", borderRadius: 20, border: "1px solid #ddd", cursor: "pointer", fontSize: 13, fontFamily: "Georgia, serif" },
  archiveItem: { display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 10, background: "#fafafa", marginBottom: 8, cursor: "pointer", border: "1px solid #eee" },
  archiveTitle: { fontWeight: "bold", fontSize: 14, color: "#1a1a1a" },
  archiveDate: { fontSize: 12, color: "#888", marginTop: 2 },
  archiveBody: { padding: "10px 16px 14px 52px", fontSize: 14, lineHeight: 1.7, color: "#555", background: "#f5f5f5", borderRadius: "0 0 10px 10px", marginBottom: 8 },
  statsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24 },
  statCard: { background: "#fff", borderRadius: 10, padding: 16, border: "1px solid #eee" },
  statVal: { fontSize: 24, fontWeight: "bold", color: "#1a1a1a" },
  statLabel: { fontSize: 12, color: "#888", marginTop: 2 },
  progRow: { marginBottom: 14 },
  progMeta: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 },
  progBar: { height: 6, background: "#eee", borderRadius: 3, overflow: "hidden" },
  progFill: { height: "100%", borderRadius: 3 },
  formBox: { background: "#fff", borderRadius: 12, padding: 20, border: "1px solid #eee" },
  formLabel: { fontSize: 11, fontWeight: "bold", letterSpacing: 1, color: "#888", marginBottom: 4 },
  input: { width: "100%", padding: "8px 12px", border: "1px solid #ddd", borderRadius: 8, fontSize: 13, fontFamily: "Georgia, serif", background: "#fafafa", boxSizing: "border-box" },
  saveBtn: { padding: "10px 22px", borderRadius: 8, background: "#1a1a1a", color: "#fff", border: "none", fontSize: 14, fontFamily: "Georgia, serif", fontWeight: "bold", cursor: "pointer" },
  alertOk: { background: "#e8f4f0", color: "#2d7a5f", padding: "10px 16px", borderRadius: 8, marginBottom: 16, fontSize: 14 },
  alertErr: { background: "#fde8e8", color: "#a33", padding: "10px 16px", borderRadius: 8, marginBottom: 16, fontSize: 14 },
  sectionTitle: { fontSize: 11, fontWeight: "bold", letterSpacing: 2, color: "#888", marginBottom: 12 },
};