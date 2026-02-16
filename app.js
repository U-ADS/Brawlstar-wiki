// ---- Config ----
const API_BASE = "https://api.brawlapi.com/v1";

// ---- Helpers ----
const norm = (s) => (s || "")
  .toLowerCase()
  .normalize("NFD")
  .replace(/\p{Diacritic}/gu, "");

async function fetchJSON(url) {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// Emoji mapping (pas possible de couvrir 100% parfaitement : fallback ⭐)
const BRAWLER_EMOJI = {
  "shelly":"🐚", "colt":"🔫", "bull":"🐂", "brock":"🚀", "dynamike":"🧨",
  "bo":"🏹", "tick":"💣", "8-bit":"🕹️", "emz":"📸", "poco":"🎸",
  "barley":"🍾", "rico":"🤖", "darryl":"🛢️", "penny":"🏴‍☠️", "carl":"⛏️",
  "jacky":"🛠️", "pam":"🧲", "piper":"☂️", "bea":"🐝", "nani":"👁️",
  "frank":"🔨", "bibi":"🏏", "edgar":"🧣", "mortis":"🦇", "tara":"🃏",
  "gene":"🧞", "spike":"🌵", "crow":"🐦", "leon":"🦎", "sandy":"😴",
  "amber":"🔥", "meg":"🦾", "surge":"⚡", "lou":"🍦", "buzz":"🦈",
  "griff":"💰", "grom":"📦", "sprout":"🌱", "colette":"📒", "fang":"🥋",
  "eve":"👾", "janet":"🎤", "otis":"🦑", "willow":"🧪", "r-t":"📺",
  "gray":"🎩", "chester":"🎲", "mandy":"🍬", "maisie":"🎯", "hank":"🦀",
  "pearl":"🍪", "charlie":"🕷️", "mico":"🐒", "melodie":"🎶",
  "lily":"🌸", "draco":"🐉"
};
function brawlerEmoji(name){
  const k = norm(name);
  if (BRAWLER_EMOJI[k]) return BRAWLER_EMOJI[k];
  // heuristique rapide si pas dans la table
  if (k.includes("spike")) return "🌵";
  if (k.includes("crow")) return "🐦";
  if (k.includes("bo")) return "🏹";
  return "⭐";
}

function utilityHint(kind, itemName){
  // Mini-description d'utilité (générique, basée sur le "type" + nom)
  const n = norm(itemName);
  if (kind === "gadget") {
    if (n.includes("dash") || n.includes("jump") || n.includes("leap")) return "Mobilité / escape rapide.";
    if (n.includes("heal") || n.includes("cure") || n.includes("repair")) return "Soin / sustain.";
    if (n.includes("shield") || n.includes("barrier")) return "Survie / tanking.";
    if (n.includes("slow") || n.includes("stun") || n.includes("freeze")) return "Contrôle : ralentit / stop.";
    return "Outil situationnel : engage, défense ou utilité.";
  }
  if (kind === "starpower") {
    if (n.includes("damage") || n.includes("power") || n.includes("boost")) return "Plus de dégâts / pression.";
    if (n.includes("heal") || n.includes("regen")) return "Sustain : tient mieux la lane.";
    if (n.includes("speed") || n.includes("fast")) return "Mobilité : reposition + chase.";
    return "Bonus passif : améliore un aspect du kit.";
  }
  if (kind === "hypercharge") {
    return "Spike de puissance court : à activer pour un push décisif.";
  }
  return "—";
}

// ---- Rendering ----
function renderRows(container, rows){
  container.innerHTML = rows.map(r => `
    <div class="row" data-search="${r.search}">
      <div class="left">
        <div class="emoji">${r.emoji || ""}</div>
        <div>
          <div class="name">${r.title}</div>
          ${r.meta ? `<div class="meta">${r.meta}</div>` : ""}
        </div>
      </div>
      <div class="meta">${r.right || ""}</div>
    </div>
  `).join("");
}

function wireSearch(input, clearBtn, listEl){
  const apply = () => {
    const q = norm(input.value.trim());
    const items = Array.from(listEl.querySelectorAll(".row"));
    items.forEach(it => {
      const s = it.getAttribute("data-search") || "";
      it.classList.toggle("hidden", q && !s.includes(q));
    });
  };
  input.addEventListener("input", apply);
  clearBtn.addEventListener("click", () => { input.value=""; apply(); input.focus(); });
  apply();
}

function setStatus(el, msg){ el.textContent = msg; }

// ---- Pages ----
async function loadBrawlersPage(){
  const status = document.getElementById("status");
  const list = document.getElementById("list");
  const input = document.getElementById("searchInput");
  const clearBtn = document.getElementById("clearBtn");

  try{
    setStatus(status, "Chargement des brawlers…");
    const data = await fetchJSON(`${API_BASE}/brawlers`);
    const brawlers = data.list || data.brawlers || [];
    brawlers.sort((a,b) => (a.name||"").localeCompare(b.name||"", "fr"));

    renderRows(list, brawlers.map(b => ({
      emoji: brawlerEmoji(b.name),
      title: b.name,
      meta: [b.rarity?.name, b.class?.name].filter(Boolean).join(" • "),
      right: "",
      search: norm(`${b.name} ${b.rarity?.name||""} ${b.class?.name||""}`)
    })));

    setStatus(status, `${brawlers.length} brawler(s)`);
    wireSearch(input, clearBtn, list);
  }catch(e){
    setStatus(status, "Impossible de charger (internet requis).");
  }
}

async function loadMapsPage(){
  const status = document.getElementById("status");
  const list = document.getElementById("list");
  const input = document.getElementById("searchInput");
  const clearBtn = document.getElementById("clearBtn");

  try{
    setStatus(status, "Chargement des maps…");
    const data = await fetchJSON(`${API_BASE}/maps`);
    const maps = data.list || data.maps || [];
    maps.sort((a,b) => (a.name||"").localeCompare(b.name||"", "fr"));

    renderRows(list, maps.map(m => ({
      emoji: "🗺️",
      title: m.name,
      meta: [m.gameMode?.name, m.environment?.name].filter(Boolean).join(" • "),
      right: m.disabled ? "⛔ désactivée" : "",
      search: norm(`${m.name} ${m.gameMode?.name||""} ${m.environment?.name||""}`)
    })));

    setStatus(status, `${maps.length} map(s)`);
    wireSearch(input, clearBtn, list);
  }catch(e){
    setStatus(status, "Impossible de charger (internet requis).");
  }
}

async function loadModesPage(){
  const status = document.getElementById("status");
  const list = document.getElementById("list");
  const input = document.getElementById("searchInput");
  const clearBtn = document.getElementById("clearBtn");

  try{
    setStatus(status, "Chargement des modes…");
    const data = await fetchJSON(`${API_BASE}/gamemodes`);
    const modes = data.list || data.gameModes || data.gamemodes || [];
    modes.sort((a,b) => (a.name||"").localeCompare(b.name||"", "fr"));

    renderRows(list, modes.map(g => ({
      emoji: "🎮",
      title: g.name,
      meta: g.description || "",
      right: "",
      search: norm(`${g.name} ${g.description||""}`)
    })));

    setStatus(status, `${modes.length} mode(s)`);
    wireSearch(input, clearBtn, list);
  }catch(e){
    setStatus(status, "Impossible de charger (internet requis).");
  }
}

async function loadEventsPage(){
  const status = document.getElementById("status");
  const list = document.getElementById("list");
  const input = document.getElementById("searchInput");
  const clearBtn = document.getElementById("clearBtn");

  try{
    setStatus(status, "Chargement des events…");
    const data = await fetchJSON(`${API_BASE}/events`);
    const events = data.active || data.list || [];
    // on affiche "active" si dispo
    const rows = (events || []).map(ev => ({
      emoji: "🧩",
      title: ev.map?.name || ev.event?.map?.name || "Event",
      meta: [ev.map?.gameMode?.name || ev.event?.gameMode?.name, ev.slot?.name].filter(Boolean).join(" • "),
      right: ev.endTime ? `⏳ fin: ${ev.endTime}` : "",
      search: norm(`${ev.map?.name||""} ${ev.map?.gameMode?.name||""} ${ev.slot?.name||""}`)
    }));

    renderRows(list, rows);
    setStatus(status, `${rows.length} event(s)`);
    wireSearch(input, clearBtn, list);
  }catch(e){
    setStatus(status, "Impossible de charger (internet requis).");
  }
}

async function loadBuildsPage(){
  const status = document.getElementById("status");
  const select = document.getElementById("brawlerSelect");
  const out = document.getElementById("out");

  try{
    setStatus(status, "Chargement des brawlers…");
    const data = await fetchJSON(`${API_BASE}/brawlers`);
    const brawlers = data.list || data.brawlers || [];
    brawlers.sort((a,b) => (a.name||"").localeCompare(b.name||"", "fr"));

    select.innerHTML = `<option value="">Choisir un brawler…</option>` + brawlers.map(b =>
      `<option value="${b.id}">${brawlerEmoji(b.name)} ${b.name}</option>`
    ).join("");

    setStatus(status, "Choisis un brawler pour voir ses gadgets / SP / hypercharge.");

    async function renderFor(id){
      if(!id){ out.innerHTML=""; return; }
      setStatus(status, "Chargement du kit…");
      const b = await fetchJSON(`${API_BASE}/brawlers/${id}`);

      const gadgets = b.gadgets || [];
      const starPowers = b.starPowers || [];
      // hypercharge: pas garanti selon API → on tente plusieurs champs
      const hyper = b.hypercharge || b.hypercharges || b.hyperCharge || [];

      const hyperList = Array.isArray(hyper) ? hyper : (hyper ? [hyper] : []);
      const hyperHTML = hyperList.length
        ? hyperList.map(h => `<li><b>${h.name || "Hypercharge"}</b> — ${utilityHint("hypercharge", h.name||"Hypercharge")}</li>`).join("")
        : `<li class="small">Aucune donnée hypercharge renvoyée par l’API pour ce brawler.</li>`;

      out.innerHTML = `
        <div class="card" style="margin-top:14px;">
          <div class="card-title">${brawlerEmoji(b.name)} ${b.name}</div>
          <p class="card-desc">Kit rangé par brawler (gadgets / pouvoirs star / hypercharge).</p>
        </div>

        <div class="card" style="margin-top:14px;">
          <div class="card-title">🧰 Gadgets <span class="badge">${gadgets.length}</span></div>
          <ul class="small">
            ${gadgets.length ? gadgets.map(g => `<li><b>${g.name}</b> — ${utilityHint("gadget", g.name)}</li>`).join("") : "<li>Aucun</li>"}
          </ul>
        </div>

        <div class="card" style="margin-top:14px;">
          <div class="card-title">✨ Pouvoirs star <span class="badge">${starPowers.length}</span></div>
          <ul class="small">
            ${starPowers.length ? starPowers.map(s => `<li><b>${s.name}</b> — ${utilityHint("starpower", s.name)}</li>`).join("") : "<li>Aucun</li>"}
          </ul>
        </div>

        <div class="card" style="margin-top:14px;">
          <div class="card-title">⚡ Hypercharge <span class="badge">${hyperList.length}</span></div>
          <ul class="small">${hyperHTML}</ul>
        </div>
      `;

      setStatus(status, "OK");
    }

    select.addEventListener("change", () => renderFor(select.value));
  }catch(e){
    setStatus(status, "Impossible de charger (internet requis).");
  }
}

// auto-boot selon la page
window.BrawlWiki = {
  loadBrawlersPage,
  loadMapsPage,
  loadModesPage,
  loadEventsPage,
  loadBuildsPage
};
	