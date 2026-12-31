import "./discussion.js";
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, serverTimestamp, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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
const fail = e => { info.textContent = "Erreur : " + (e.code || e.message); };

make(box, "h2", "À proximité");
make(box, "button", "Me rendre visible / actualiser", () => search());
make(box, "button", "Me masquer", async () => {
  try {
    await deleteDoc(doc(db, "proches", auth.currentUser.uid));
    list.textContent = "";
    info.textContent = "Vous êtes masqué.";
  } catch (e) { fail(e); }
});
const info = make(box, "p", "");
const list = make(box, "div", "");
make(box, "h2", "Invitations reçues");
const received = make(box, "div", "");
make(box, "h2", "Invitations envoyées");
const sent = make(box, "div", "");

const round = x => Math.round(x * 200) / 200;
const km = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180)) * 111;
const label = { pending: "en attente", accepted: "acceptée ✅", refused: "refusée" };

async function invite(to, toNom) {
  try {
    const from = auth.currentUser.uid;
    const p = (await getDoc(doc(db, "users", from))).data();
    await setDoc(doc(db, "invites", from + "_" + to), { from, to, fromNom: p.nom, toNom, status: "pending", at: serverTimestamp() });
    info.textContent = "Invitation envoyée à " + toNom;
  } catch (e) {
    info.textContent = e.code === "permission-denied" ? "Invitation déjà envoyée ou impossible." : "Erreur : " + e.code;
  }
}

function search() {
  info.textContent = "Recherche…";
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const uid = auth.currentUser.uid;
      const p = (await getDoc(doc(db, "users", uid))).data();
      if (!p) { info.textContent = "Enregistrez d’abord votre profil."; return; }
      const me = { nom: p.nom, age: p.age, gouts: p.gouts, lat: round(pos.coords.latitude), lng: round(pos.coords.longitude), at: serverTimestamp() };
      await setDoc(doc(db, "proches", uid), me);
      const since = Timestamp.fromMillis(Date.now() - 55 * 60000);
      const all = await getDocs(query(collection(db, "proches"), where("at", ">", since)));
      list.textContent = "";
      all.forEach(d => {
        const x = d.data(), k = km(me, x);
        if (d.id === uid || k > 2) return;
        const line = make(list, "p", x.nom + ", " + x.age + " ans · " + x.gouts + " · " + (k < 1 ? "à moins de 1 km" : "à environ 1 à 2 km") + " ");
        make(line, "button", "Inviter", () => invite(d.id, x.nom));
        line.dataset.uid = d.id;
      });
      info.textContent = "Vous êtes visible (1 heure). Personnes trouvées : " + list.children.length;
    } catch (e) { fail(e); }
  }, () => { info.textContent = "Autorisez la localisation puis réessayez."; });
}

let stops = [];
onAuthStateChanged(auth, user => {
  stops.forEach(stop => stop());
  stops = [];
  box.hidden = !user;
  info.textContent = list.textContent = received.textContent = sent.textContent = "";
  if (!user) return;
  stops.push(onSnapshot(query(collection(db, "invites"), where("to", "==", user.uid)), s => {
    received.textContent = "";
    s.forEach(d => {
      const x = d.data();
      const line = make(received, "p", x.fromNom + " : " + label[x.status] + " ");
      if (x.status !== "pending") return;
      make(line, "button", "Accepter", () => updateDoc(d.ref, { status: "accepted" }).catch(fail));
      make(line, "button", "Refuser", () => updateDoc(d.ref, { status: "refused" }).catch(fail));
    });
  }, fail));
  stops.push(onSnapshot(query(collection(db, "invites"), where("from", "==", user.uid)), s => {
    sent.textContent = "";
    s.forEach(d => make(sent, "p", d.data().toNom + " : " + label[d.data().status]));
  }, fail));
});
