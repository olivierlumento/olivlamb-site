import fs from "node:fs";

function resume(inputPath) {
  try {
    const raw = fs.readFileSync(inputPath, "utf8").replace(/^---[\s\S]*?---/, "");
    const t = raw.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/<[^>]+>/g, " ").replace(/[#*_>]/g, "").replace(/\s+/g, " ").trim();
    const m = t.match(/^(.{40,200}?[.!?…])\s/);
    return m ? m[1] : t.slice(0, 180);
  } catch { return ""; }
}
// tri par année de début : 2009–2011 se range en 2009
const annee = (a) => { const ys = String(a || "").match(/\d{4}/g); return ys ? Math.min(...ys.map(Number)) : 0; };

export default {
  layout: "layouts/film.njk",
  permalink: (data) => `/films/${data.page.fileSlug}/`,
  bodyClass: "page-film",
  eleventyComputed: {
    tri: (data) => annee(data.annee),
    signature: (data) => {
      if (data.signature) return data.signature;
      const serie = /\d\s*[x×]\s*\d|épisodes/i.test(String(data.duree || ""));
      const m = String(data.role || "").match(/avec (.+)$/i);
      return (serie ? "une série" : "un film") + " d’Olivier Lambert" + (m ? " et " + m[1] : "");
    },
    titreSuite: (data) => {
      const serie = /\d\s*[x×]\s*\d|épisodes/i.test(String(data.duree || ""));
      const c = String(data.categorie || "");
      const genre = c === "Documentaire" ? (serie ? "série documentaire" : "documentaire")
        : c === "Fiction" ? (serie ? "série" : "court-métrage") : (serie ? "série" : "film");
      return `${genre} d’Olivier Lambert`;
    },
    description: (data) => data.description || `${data.titre}, ${data.signature}. ${resume(data.page.inputPath)}`.trim(),
    ogImage: (data) => data.affiche || (data.photos && data.photos[0] && data.photos[0].image) || "",
  },
};
