import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";
import Image from "@11ty/eleventy-img";
import { HtmlBasePlugin } from "@11ty/eleventy";

const GENRES = { Documentaire: "doc", Fiction: "fic", Institutionnel: "inst" };

function videoInfo(url) {
  if (!url) return null;
  let m = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (m) return { type: "vimeo", id: m[1], hash: m[2] || "", embed: `https://player.vimeo.com/video/${m[1]}?${m[2] ? "h=" + m[2] + "&" : ""}autoplay=1&dnt=1` };
  m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (m) return { type: "youtube", id: m[1], embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` };
  return { type: "lien", url };
}

async function picture(src, alt = "", sizes = "100vw", cls = "", eager = false) {
  if (!src) return "";
  const file = path.join(".", src.replace(/^\//, ""));
  if (!fs.existsSync(file)) {
    return `<span class="img-manquante ${cls}" role="img" aria-label="${alt}"></span>`;
  }
  const meta = await Image(file, {
    widths: [480, 960, 1600],
    formats: ["webp", "jpeg"],
    outputDir: "./_site/img/",
    urlPath: "/img/",
    sharpJpegOptions: { quality: 80, mozjpeg: true },
    sharpWebpOptions: { quality: 78 },
  });
  return Image.generateHTML(meta, {
    alt, sizes, class: cls,
    loading: eager ? "eager" : "lazy",
    decoding: "async",
    ...(eager ? { fetchpriority: "high" } : {}),
  });
}

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("images");
  eleventyConfig.addShortcode("annee", () => String(new Date().getFullYear()));
  eleventyConfig.addPassthroughCopy({ "static": "/" });
  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("tools/**");
  eleventyConfig.ignores.add("GUIDE.md");

  eleventyConfig.addCollection("films", (api) =>
    api.getFilteredByGlob("content/films/*.md")
      .filter((f) => f.data.visible !== false)
      .sort((a, b) => (b.data.tri || 0) - (a.data.tri || 0) || (a.data.ordre ?? 99) - (b.data.ordre ?? 99))
  );

  eleventyConfig.addCollection("redirections", (api) =>
    api.getFilteredByGlob("content/films/*.md")
      .filter((f) => f.data.ancienne_url && f.data.ancienne_url !== `/films/${f.page.fileSlug}/`)
  );

  eleventyConfig.addFilter("genre", (c) => GENRES[c] || "doc");
  eleventyConfig.addFilter("video", videoInfo);
  eleventyConfig.addFilter("hote", (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } });
  eleventyConfig.addFilter("premiere_phrase", (s) => {
    const t = String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const m = t.match(/^(.{40,220}?[.!?…])\s/);
    return m ? m[1] : t.slice(0, 200);
  });
  eleventyConfig.addFilter("voisins", (films, url) => {
    const i = films.findIndex((f) => f.url === url);
    return { prev: films[i - 1] || films[films.length - 1], next: films[i + 1] || films[0] };
  });
  eleventyConfig.addFilter("compte", (films, g) => films.filter((f) => GENRES[f.data.categorie] === g).length);
  eleventyConfig.addFilter("md", (s) => String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>'));
  // Initiales O et L dessinées sur le nom
  eleventyConfig.addFilter("initiales", (s) => String(s || "").replace(
    /Olivier Lambert/g,
    '<span class="nw"><span class="ini ini-o" aria-hidden="true"></span><span class="sr">O</span>livier</span> <span class="nw"><span class="ini ini-l" aria-hidden="true"></span><span class="sr">L</span>ambert</span>'
  ));
  eleventyConfig.addGlobalData("version", () => Date.now().toString(36));
  eleventyConfig.addAsyncShortcode("picture", picture);
  eleventyConfig.addFilter("absolu", (u, base) => (u && !/^https?:/.test(u) ? base.replace(/\/$/, "") + u : u));

  return {
    dir: { input: ".", includes: "_includes", data: "_data", output: "_site" },
    pathPrefix: process.env.PATH_PREFIX || "/",
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "md", "html"],
  };
}
