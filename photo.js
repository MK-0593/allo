import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const auth = getAuth(getApp()), db = getFirestore(getApp());
const zone = document.createElement("div");
zone.innerHTML = '<img alt="Ma photo" width="120" height="120" hidden style="border-radius:50%;display:block;margin:0 auto 8px"><label>Ma photo (visible par les personnes proches)<input type="file" accept="image/*" style="display:block;width:100%;padding:12px 0"></label><button type="button" class="s" hidden style="width:100%">Retirer ma photo</button><p></p>';
document.getElementById("profil").prepend(zone);
const [img, input, remove, info] = ["img", "input", "button", "p"].map(s => zone.querySelector(s));
const ref = () => doc(db, "photos", auth.currentUser.uid);
const show = src => {
  img.hidden = remove.hidden = !src;
  if (src) img.src = src; else img.removeAttribute("src");
};

input.onchange = async () => {
  const file = input.files[0];
  if (!file) return;
  info.textContent = "Envoi…";
  try {
    const bmp = await createImageBitmap(file);
    const side = Math.min(bmp.width, bmp.height);
    const c = document.createElement("canvas");
    c.width = c.height = 160;
    c.getContext("2d").drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 160, 160);
    const data = c.toDataURL("image/jpeg", 0.7);
    await setDoc(ref(), { data });
    show(data);
    info.textContent = "Photo enregistrée ✅";
  } catch (e) { info.textContent = "Erreur : " + (e.code || e.message); }
};
remove.onclick = async () => {
  try {
    await deleteDoc(ref());
    show("");
    info.textContent = "Photo retirée.";
  } catch (e) { info.textContent = "Erreur : " + (e.code || e.message); }
};
onAuthStateChanged(auth, async user => {
  show("");
  info.textContent = "";
  if (!user) return;
  try { show((await getDoc(ref())).data()?.data); }
  catch (e) { info.textContent = "Erreur : " + (e.code || e.message); }
});

