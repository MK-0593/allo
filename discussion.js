import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, onSnapshot, query, where, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const auth = getAuth(getApp()), db = getFirestore(getApp());
const box = document.createElement("section");
box.hidden = true;
document.querySelector("main").append(box);
const make = (parent, tag, text, click) => {
  const e = document.createElement(tag);
  e.textContent = text;
  if (tag === "button") { e.style.margin = "4px 8px 4px 0"; e.onclick = click; }
  parent.append(e);
  return e;
};
make(box, "h2", "Mes contacts");
const info = make(box, "p", "");
const people = make(box, "div", "");
const chat = make(box, "div", "");
const title = make(chat, "h3", "");
const msgs = make(chat, "div", "");
const input = make(chat, "input", "");
input.placeholder = "Votre message";
input.maxLength = 500;
make(chat, "button", "Envoyer", () => send());
make(chat, "button", "Fermer", () => close());
chat.hidden = true;
const fail = e => { info.textContent = "Erreur : " + (e.code || e.message); };

let me, current, stopChat, stops = [];
let out = [], into = [], blocked = new Set();

function close() {
  if (stopChat) stopChat();
  stopChat = current = null;
  chat.hidden = true;
  msgs.textContent = input.value = "";
}
function open(c) {
  close();
  current = c;
  chat.hidden = false;
  title.textContent = "Discussion avec " + c.nom;
  stopChat = onSnapshot(query(collection(db, "invites", c.invite, "messages"), orderBy("at")), s => {
    msgs.textContent = "";
    s.forEach(d => make(msgs, "p", (d.data().from === me ? "Moi : " : c.nom + " : ") + d.data().text));
  }, fail);
}
async function send() {
  const text = input.value.trim();
  if (!text || !current) return;
  input.value = "";
  try {
    await addDoc(collection(db, "invites", current.invite, "messages"), { from: me, text, at: serverTimestamp() });
    info.textContent = "";
  } catch (e) { info.textContent = "Message non envoyé."; input.value = text; }
}
async function block(c) {
  if (!confirm("Bloquer " + c.nom + " ?")) return;
  try {
    await setDoc(doc(db, "blocks", me + "_" + c.id), { by: me, other: c.id });
    close();
    info.textContent = c.nom + " est bloqué.";
  } catch (e) { fail(e); }
}
async function report(c) {
  const reason = prompt("Pourquoi signaler " + c.nom + " ?");
  if (!reason) return;
  try {
    await addDoc(collection(db, "reports"), { from: me, about: c.id, reason: reason.slice(0, 500), at: serverTimestamp() });
    info.textContent = "Signalement envoyé.";
  } catch (e) { fail(e); }
}
function draw() {
  const all = new Map();
  [...out, ...into].forEach(x => {
    const id = x.from === me ? x.to : x.from;
    const c = { id, nom: x.from === me ? x.toNom : x.fromNom, invite: x.invite, ok: x.status === "accepted" };
    if (!all.has(id) || c.ok) all.set(id, c);
  });
  people.textContent = "";
  all.forEach(c => {
    if (blocked.has(c.id)) return;
    const line = make(people, "p", c.nom + " ");
    line.dataset.uid = c.id;
    if (c.ok) make(line, "button", "Discuter", () => open(c));
    make(line, "button", "Bloquer", () => block(c));
    make(line, "button", "Signaler", () => report(c));
  });
}
onAuthStateChanged(auth, user => {
  stops.forEach(stop => stop());
  stops = []; out = []; into = []; blocked = new Set();
  close();
  people.textContent = info.textContent = "";
  box.hidden = !user;
  if (!user) return;
  me = user.uid;
  const watch = (name, field, save) => stops.push(onSnapshot(query(collection(db, name), where(field, "==", me)), s => {
    save(s.docs.map(d => ({ ...d.data(), invite: d.id })));
    draw();
  }, fail));
  watch("invites", "from", a => out = a);
  watch("invites", "to", a => into = a);
  watch("blocks", "by", a => blocked = new Set(a.map(x => x.other)));
});
