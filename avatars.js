import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const db = getFirestore(getApp());
const main = document.querySelector("main");
const cache = new Map();

function add() {
  main.querySelectorAll("p[data-uid]:not([data-photo])").forEach(async p => {
    p.dataset.photo = "1";
    const uid = p.dataset.uid;
    if (!cache.has(uid)) cache.set(uid, getDoc(doc(db, "photos", uid)).then(s => s.data()?.data).catch(() => null));
    const data = await cache.get(uid);
    if (!data || !data.startsWith("data:image/")) return;
    const img = document.createElement("img");
    img.src = data;
    img.alt = "";
    img.style.cssText = "width:48px;height:48px;border-radius:50%;vertical-align:middle;margin-right:10px";
    p.prepend(img);
  });
}
new MutationObserver(add).observe(main, { subtree: true, childList: true });
add();
