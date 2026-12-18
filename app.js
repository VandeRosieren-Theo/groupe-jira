/* CampusConnect — prototype front-end (conception).
   Données simulées dans localStorage : pas de vrai backend.
   À remplacer par une API + base de données + hachage serveur (bcrypt/argon2). */
const CC = (() => {
  const K = { users: "cc_users", session: "cc_session", regs: "cc_registrations" };
  const MIN_PASSWORD = 8;
  // À CONFIRMER avec le Product Owner : domaine(s) autorisé(s) pour l'e-mail universitaire.
  // Vide = tout e-mail valide accepté.
  const ALLOWED_DOMAINS = [];

  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  // Événements de démonstration (dates relatives à aujourd'hui). `taken` = places déjà prises hors utilisateurs locaux.
  const day = n => { const d = new Date(); d.setHours(18, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString(); };
  const EVENTS = [
    { id: "ev-1", title: "Soirée d'intégration", date: day(-3), place: "Hall principal", capacity: 150, taken: 140 },
    { id: "ev-2", title: "Tournoi e-sport inter-promos", date: day(4), place: "Salle Gaming, bât. B", capacity: 32, taken: 32 },
    { id: "ev-3", title: "Conférence : carrières en cybersécurité", date: day(6), place: "Amphi A", capacity: 120, taken: 87 },
    { id: "ev-4", title: "Atelier CV et LinkedIn", date: day(9), place: "Salle 204", capacity: 30, taken: 26 },
    { id: "ev-5", title: "Hackathon 24 h", date: day(21), place: "Fab Lab", capacity: 60, taken: 12 },
  ];

  const norm = e => e.trim().toLowerCase();
  const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) &&
    (!ALLOWED_DOMAINS.length || ALLOWED_DOMAINS.includes(e.split("@")[1]));

  async function hash(pw) {
    if (!(window.crypto && crypto.subtle)) return "plain:" + pw; // repli prototype
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  const session = () => read(K.session, null);
  const users = () => read(K.users, []);
  const regs = () => read(K.regs, []);

  async function register({ name, email, password }) {
    const errors = {};
    name = name.trim(); email = norm(email);
    if (!name) errors.name = "Saisissez votre nom.";
    if (!validEmail(email)) errors.email = "Saisissez une adresse e-mail universitaire valide.";
    if (password.length < MIN_PASSWORD) errors.password = `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`;
    if (!errors.email && users().some(u => u.email === email)) errors.email = "Cette adresse e-mail est déjà utilisée.";
    if (Object.keys(errors).length) return { ok: false, errors };
    const u = { id: "u-" + Date.now(), name, email, pw: await hash(password) };
    write(K.users, [...users(), u]);
    write(K.session, { id: u.id, name: u.name, email: u.email });
    return { ok: true };
  }

  async function login({ email, password }) {
    email = norm(email);
    const u = users().find(x => x.email === email);
    // Message volontairement identique, que l'e-mail ou le mot de passe soit faux.
    if (!u || u.pw !== await hash(password)) return { ok: false };
    write(K.session, { id: u.id, name: u.name, email: u.email });
    return { ok: true };
  }

  const logout = () => { localStorage.removeItem(K.session); location.href = "login.html"; };

  const upcoming = () => EVENTS.filter(e => new Date(e.date) > new Date()).sort((a, b) => new Date(a.date) - new Date(b.date));
  const eventById = id => EVENTS.find(e => e.id === id);
  const remaining = ev => Math.max(0, ev.capacity - ev.taken - regs().filter(r => r.eventId === ev.id).length);
  const isRegistered = (ev, s = session()) => !!s && regs().some(r => r.eventId === ev.id && r.userId === s.id);

  function enroll(eventId) {
    const s = session(), ev = eventById(eventId);
    if (!s) return { ok: false, reason: "auth" };
    if (!ev) return { ok: false, reason: "unknown" };
    if (isRegistered(ev, s)) return { ok: false, reason: "duplicate" };
    if (remaining(ev) <= 0) return { ok: false, reason: "full" };
    write(K.regs, [...regs(), { userId: s.id, eventId, at: new Date().toISOString() }]);
    return { ok: true };
  }

  const myRegistrations = () => {
    const s = session(); if (!s) return [];
    return regs().filter(r => r.userId === s.id)
      .map(r => ({ ...r, event: eventById(r.eventId) })).filter(r => r.event)
      .sort((a, b) => new Date(a.event.date) - new Date(b.event.date));
  };

  const fmt = {
    day: iso => new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit" }),
    month: iso => new Date(iso).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }),
    full: iso => new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }),
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function nav(current) {
    const s = session();
    const link = (href, label) => `<a href="${href}"${current === href ? ' aria-current="page"' : ""}>${label}</a>`;
    document.getElementById("site-header").innerHTML = `
      <div class="in"><a class="brand" href="events.html">CampusConnect</a>
      <nav class="main" aria-label="Navigation principale">
        ${link("events.html", "Événements")}
        ${s ? link("my-registrations.html", "Mes inscriptions") + `<span class="who">${esc(s.name)}</span><button class="btn ghost" id="logout" type="button">Se déconnecter</button>`
            : link("login.html", "Se connecter") + link("register.html", "Créer un compte")}
      </nav></div>`;
    const lo = document.getElementById("logout"); if (lo) lo.addEventListener("click", logout);
  }

  function toast(msg) {
    const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3000);
  }

  return { session, register, login, logout, upcoming, remaining, isRegistered, enroll, myRegistrations, fmt, esc, nav, toast, MIN_PASSWORD };
})();
