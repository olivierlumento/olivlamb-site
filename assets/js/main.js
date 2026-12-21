// Olivier Lambert — petites interactions, sans dépendance
document.documentElement.classList.add("js");

// En-tête : filet au défilement
const entete = document.querySelector(".top");
const onScroll = () => entete && entete.classList.toggle("scrolle", window.scrollY > 8);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// Apparition douce
const els = document.querySelectorAll(".rv");
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -6% 0px" });
  els.forEach((el) => io.observe(el));
} else { els.forEach((el) => el.classList.add("in")); }

// Filtres par genre (accueil et filmographie)
document.querySelectorAll(".filtres").forEach((box) => {
  const zone = box.parentElement;
  const set = (f) => {
    zone.dataset.filtre = f;
    box.classList.toggle("actif", f !== "tout");
    box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === f)));
    zone.querySelectorAll(".rv").forEach((el) => el.classList.add("in"));
    if (history.replaceState) history.replaceState(null, "", f === "tout" ? location.pathname : `${location.pathname}?genre=${f}`);
  };
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) set(b.dataset.f); });
  const q = new URLSearchParams(location.search).get("genre");
  if (["doc", "fic", "inst"].includes(q)) set(q);
});

// Lecteur vidéo : l'iframe ne se charge qu'au clic (plus rapide, sans pisteurs)
document.querySelectorAll(".lecteur[data-embed]").forEach((box) => {
  box.querySelector(".lire").addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = box.dataset.embed;
    f.allow = "autoplay; fullscreen; picture-in-picture";
    f.allowFullscreen = true;
    f.title = "Vidéo";
    box.appendChild(f);
    box.querySelector(".lire").remove();
  });
});

// Visionneuse photos
const dlg = document.querySelector(".visionneuse");
if (dlg && dlg.showModal) {
  const im = dlg.querySelector("img");
  document.querySelectorAll(".zoom").forEach((b) => b.addEventListener("click", () => {
    const img = b.querySelector("img");
    if (!img) return;
    const srcs = (b.querySelector("source[type='image/webp']") || {}).srcset || img.srcset || img.src;
    const best = String(srcs).split(",").map((s) => s.trim().split(" ")[0]).pop();
    im.src = best || img.src; im.alt = img.alt;
    dlg.showModal();
  }));
  dlg.addEventListener("click", () => dlg.close());
}
