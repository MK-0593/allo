import "./avatars.js";
import "./photo.js";
const main = document.querySelector("main");

const css = document.createElement("style");
css.textContent = ".off{display:none!important}nav{display:flex;gap:6px;margin-bottom:12px}nav button{flex:1;padding:0 4px;background:#fff;color:#14231D;border:1px solid #6B7A74}nav button.on{background:#0B6B4F;color:#fff}section p{background:#fff;border-radius:14px;padding:12px}section p:empty{display:none}h1{display:flex;align-items:center;gap:10px}";
document.head.append(css);

document.querySelector("h1").innerHTML = '<svg width="52" height="52" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="#0B6B4F"/><g stroke="#fff" stroke-linecap="round" fill="#fff"><path d="M37 62L18 42" stroke-width="12"/><path d="M65 52L80 24" stroke-width="10"/><rect x="33" y="46" width="38" height="31" rx="12" stroke="none"/><path d="M45 73L48 87H62L63 73" stroke-width="6"/></g></svg>Alo';

const nav = document.createElement("nav");
let tab = "Profil";
["Profil", "Proximité", "Contacts"].forEach(name => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = name;
  b.onclick = () => { tab = name; paint(); };
  nav.append(b);
});
document.querySelector("h1").after(nav);

const colors = [[/musique|chant|danse/i, "#6B3FA0"], [/sport|foot|basket/i, "#1D5FA8"], [/lecture|livre/i, "#9A4D00"]];

function paint() {
  const profil = document.getElementById("profil");
  nav.classList.toggle("off", profil.hidden);
  [...nav.children].forEach(b => b.classList.toggle("on", b.textContent === tab));
  profil.classList.toggle("off", tab !== "Profil");
  main.querySelectorAll("section").forEach(s => {
    const title = s.querySelector("h2").textContent;
    s.classList.toggle("off", title === "Mes contacts" ? tab !== "Contacts" : tab !== "Proximité");
  });
  main.querySelectorAll("section p").forEach(p => {
    const parts = p.textContent.split(" · ");
    if (parts.length < 3) return;
    const found = colors.find(c => c[0].test(parts[1]));
    const color = found ? found[1] : "#0B6B4F";
    p.style.borderLeft = "8px solid " + color;
    const button = p.querySelector("button");
    if (button) button.style.background = color;
  });
}
new MutationObserver(paint).observe(main, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
paint();
