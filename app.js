// CampusConnect – prototype Sprint 1
// Les données sont gardées dans le navigateur (localStorage) : rien n'est envoyé à un serveur.
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day = n => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return d; };
const fmt = d => d.toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'});
const colors = {Soirée:'#7A3E9D', Tech:'#1F5FAF', Sport:'#2F7D4E', Carrière:'#B4400F', Culture:'#9C2F4F'};

// Données de départ (exemples). d = nombre de jours par rapport à aujourd'hui.
const seed = () => ({
  accounts: [{name:'Compte démo', email:'demo@efrei.net', pass:'campus2026'}],
  user: null,
  regs: {},
  events: [
    {id:1, title:'Soirée de rentrée du BDE', cat:'Soirée', d:-3, time:'20h00', place:'Foyer étudiant', total:120, taken:120, desc:'Événement déjà passé : il ne doit pas apparaître dans la liste.'},
    {id:2, title:'Hackathon IA 24 h', cat:'Tech', d:2, time:'09h00', place:'Amphi A, bâtiment principal', total:40, taken:31, desc:'Par équipes de 4, construisez un projet d’IA en 24 heures. Repas fournis.'},
    {id:3, title:'Tournoi e-sport inter-promos', cat:'Sport', d:5, time:'14h00', place:'Salle 210', total:16, taken:15, desc:'Tournoi en équipes. Plus qu’une place.'},
    {id:4, title:'Atelier CV et LinkedIn', cat:'Carrière', d:8, time:'12h30', place:'Salle 104', total:25, taken:9, desc:'Le service carrières relit votre CV et votre profil LinkedIn avant la recherche de stage.'},
    {id:5, title:'Conférence cybersécurité', cat:'Tech', d:12, time:'18h00', place:'Amphi B', total:150, taken:62, desc:'Un ingénieur sécurité présente les attaques les plus courantes et comment s’en protéger.'},
    {id:6, title:'Sortie théâtre', cat:'Culture', d:19, time:'19h30', place:'Rendez-vous à l’accueil', total:30, taken:30, desc:'Sortie organisée par l’association culturelle. Complet.'}
  ]
});

const KEY = 'campusconnect-proto';
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { S = seed(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const flashSet = f => { try { sessionStorage.setItem('flash', JSON.stringify(f)); } catch {} };
const flashGet = () => { try { const f = JSON.parse(sessionStorage.getItem('flash')); sessionStorage.removeItem('flash'); return f; } catch { return null; } };
const go = (url, f) => { if (f) flashSet(f); save(); location.href = url; };

const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const left = e => e.total - e.taken;
const upcoming = () => S.events.filter(e => e.d >= 0).sort((a, b) => a.d - b.d);
const mine = () => S.user ? (S.regs[S.user.email] || []) : [];
let flash = flashGet();

// Page protégée : il faut être connecté
if (page === 'mine' && !S.user) go('login.html', ['err', 'Connectez-vous pour voir vos inscriptions.']);

function nav() {
  const link = (href, label, p, cls = '') => `<a class="nb ${cls}" href="${href}" ${page === p ? 'aria-current="page"' : ''}>${label}</a>`;
  let h = link('index.html', 'Événements', 'events');
  if (S.user) h += link('mes-inscriptions.html', 'Mes inscriptions', 'mine')
    + `<span class="who">Connecté : ${esc(S.user.name)}</span><button data-act="logout" class="ghost">Se déconnecter</button>`;
  else h += link('login.html', 'Se connecter', 'login') + link('inscription.html', 'Créer un compte', 'signup', 'btn');
  $('#nav').innerHTML = h;
}
const msg = () => flash ? `<p class="msg ${flash[0]}" role="status">${esc(flash[1])}</p>` : '';
const seats = e => { const n = left(e); return n === 0 ? '<p class="seats full">Complet</p>' : `<p class="seats ${n <= 3 ? 'low' : ''}">${n} place${n > 1 ? 's' : ''} restante${n > 1 ? 's' : ''} sur ${e.total}</p>`; };
function regBtn(e) {
  if (!S.user) return '';
  if (mine().includes(e.id)) return '<button class="ghost" disabled>Inscrit</button>';
  if (left(e) === 0) return '<button class="btn" disabled>Complet</button>';
  return `<button class="btn" data-reg="${e.id}">S’inscrire</button>`;
}
const card = e => `<article class="ev"><div class="band" style="background:${colors[e.cat]}">${esc(e.cat)}</div><div class="body">
  <h3>${esc(e.title)}</h3><p class="meta">${esc(fmt(day(e.d)))} · ${esc(e.time)}</p><p class="meta">${esc(e.place)}</p>${seats(e)}
  <div class="act"><a class="ghost nb" href="evenement.html?id=${e.id}">Voir le détail</a>${regBtn(e)}</div></div></article>`;

const views = {
  events: () => `${msg()}<div class="head"><div><h1>Événements à venir</h1><p>Triés par date. Les événements passés ne sont pas affichés.</p></div>
    ${S.user ? '' : '<p class="meta">Connectez-vous pour vous inscrire.</p>'}</div><div class="grid">${upcoming().map(card).join('')}</div>`,
  detail: () => {
    const e = S.events.find(x => x.id === +params.get('id'));
    if (!e) return '<p class="empty">Événement introuvable. <a href="index.html">Voir les événements</a></p>';
    const b = S.user ? regBtn(e) : '<p class="meta">Connectez-vous pour vous inscrire.</p><a class="ghost nb" href="login.html">Se connecter</a>';
    return `${msg()}<p><a class="link" href="index.html">← Tous les événements</a></p><div class="detail">
      <div><div class="band" style="background:${colors[e.cat]}">${esc(e.cat)}</div><h1 style="font-size:clamp(30px,4.5vw,44px);margin:22px 0 10px">${esc(e.title)}</h1><p>${esc(e.desc)}</p></div>
      <aside class="panel"><p class="meta"><b>Date :</b> ${esc(fmt(day(e.d)))} à ${esc(e.time)}</p><p class="meta"><b>Lieu :</b> ${esc(e.place)}</p>
      ${seats(e)}<div class="bar" aria-hidden="true"><i style="width:${Math.round(e.taken / e.total * 100)}%"></i></div>${b}</aside></div>`;
  },
  mine: () => {
    const l = mine().map(id => S.events.find(e => e.id === id)).sort((a, b) => a.d - b.d);
    return `${msg()}<div class="head"><div><h1>Mes inscriptions</h1><p>${l.length} événement${l.length > 1 ? 's' : ''}</p></div></div>
      ${l.length ? `<div class="grid">${l.map(card).join('')}</div>` : '<p class="empty">Aucune inscription pour l’instant. <a href="index.html">Voir les événements</a></p>'}`;
  },
  signup: () => `${msg()}<div class="head"><div><h1>Créer un compte</h1><p>Avec votre e-mail universitaire.</p></div></div>
    <form class="box" id="fs" novalidate><label>Nom<input id="sn" autocomplete="name" required></label>
    <label>E-mail universitaire<input id="se" type="email" autocomplete="email" placeholder="prenom.nom@efrei.net" required></label>
    <label>Mot de passe <span class="hint">8 caractères minimum</span><input id="sp" type="password" autocomplete="new-password" required></label>
    <button class="btn" type="submit">Créer mon compte</button><p class="meta">Déjà inscrit ? <a class="link" href="login.html">Se connecter</a></p></form>`,
  login: () => `${msg()}<div class="head"><div><h1>Se connecter</h1><p>Compte d’essai : demo@efrei.net / campus2026</p></div></div>
    <form class="box" id="fl" novalidate><label>E-mail<input id="le" type="email" autocomplete="username" required></label>
    <label>Mot de passe<input id="lp" type="password" autocomplete="current-password" required></label>
    <button class="btn" type="submit">Se connecter</button><p class="meta">Pas encore de compte ? <a class="link" href="inscription.html">Créer un compte</a></p></form>`
};
function render() { nav(); $('#view').innerHTML = views[page](); flash = null; }

document.addEventListener('click', ev => {
  const t = ev.target.closest('button'); if (!t) return;
  if (t.dataset.act === 'logout') { S.user = null; return go('index.html', ['ok', 'Vous êtes déconnecté.']); }
  if (t.dataset.reg) {
    const e = S.events.find(x => x.id === +t.dataset.reg), l = S.regs[S.user.email] || (S.regs[S.user.email] = []);
    if (l.includes(e.id)) flash = ['err', 'Vous êtes déjà inscrit à cet événement.'];
    else if (left(e) === 0) flash = ['err', 'Cet événement est complet.'];
    else { l.push(e.id); e.taken++; save(); flash = ['ok', `Inscription confirmée : ${e.title}. Retrouvez-la dans « Mes inscriptions ».`]; }
    render(); scrollTo(0, 0);
  }
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'fs') {
    const n = $('#sn').value.trim(), e = $('#se').value.trim().toLowerCase(), p = $('#sp').value;
    let err = null;
    if (!n || !e || !p) err = 'Remplissez le nom, l’e-mail et le mot de passe.';
    else if (!/^[^@\s]+@efrei\.(net|fr)$/.test(e)) err = 'Utilisez votre e-mail universitaire (@efrei.net ou @efrei.fr).';
    else if (S.accounts.some(a => a.email === e)) err = 'Cet e-mail est déjà utilisé.';
    else if (p.length < 8) err = 'Le mot de passe doit faire au moins 8 caractères.';
    if (err) { flash = ['err', err]; return render(); }
    S.accounts.push({name: n, email: e, pass: p});
    return go('login.html', ['ok', 'Compte créé. Vous pouvez maintenant vous connecter.']);
  }
  if (ev.target.id === 'fl') {
    const e = $('#le').value.trim().toLowerCase(), p = $('#lp').value, a = S.accounts.find(x => x.email === e && x.pass === p);
    if (!a) { flash = ['err', 'E-mail ou mot de passe incorrect.']; return render(); }
    S.user = a;
    return go('index.html', ['ok', `Bienvenue, ${a.name} !`]);
  }
});
render();
}
