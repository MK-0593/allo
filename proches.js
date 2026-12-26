import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, serverTimestamp, Timestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const auth = getAuth(getApp()), db = getFirestore(getApp());
const box = document.createElement("section");
box.hidden = true;
document.querySelector("main").append(box);
const add = (tag, text) => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.style.marginRight = "8px";
  box.append(e);
  return e;
};
add("h2", "À proximité");
const on = add("button", "Me rendre visible / actualiser");
const off = add("button", "Me masquer");
const info = add("p", "Vous n’avez rien activé.");
const list = add("div", "");
const round = x => Math.round(x * 200) / 200;
const km = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180)) * 111;

on.onclick = () => {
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
        const line = document.createElement("p");
        line.textContent = x.nom + ", " + x.age + " ans · " + x.gouts + " · " + (k < 1 ? "à moins de 1 km" : "à environ 1 à 2 km");
        list.append(line);
      });
      info.textContent = "Vous êtes visible (1 heure). Personnes trouvées : " + list.children.length;
    } catch (e) { info.textContent = "Erreur : " + (e.code || e.message); }
  }, () => { info.textContent = "Autorisez la localisation puis réessayez."; });
};
off.onclick = async () => {
  try {
    await deleteDoc(doc(db, "proches", auth.currentUser.uid));
    list.textContent = "";
    info.textContent = "Vous êtes masqué.";
  } catch (e) { info.textContent = "Erreur : " + (e.code || e.message); }
};
onAuthStateChanged(auth, user => {
  box.hidden = !user;
  list.textContent = "";
  info.textContent = "Touchez un bouton.";
});
