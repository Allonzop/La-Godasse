/* Aperçu KRAON : pastille temporaire pour passer de la version 4 à la version 5.
   Indépendante du site. Pour la retirer, supprimer la ligne <script src="...apercu-kraon.js"> des pages. */
(function () {
  "use strict";
  var script = document.currentScript || document.querySelector('script[src*="apercu-kraon.js"]');
  if (!script || document.getElementById("kraon-apercu")) return;

  var racine = new URL(".", script.src).pathname;          // dossier du site, ex. /La-Godasse/
  var chemin = location.pathname;
  var relatif = chemin.indexOf(racine) === 0 ? chemin.slice(racine.length) : chemin.replace(/^.*\//, "");
  var enV5 = /^v5\//.test(relatif);
  var page = relatif.replace(/^v5\//, "") || "index.html";
  if (/\/$/.test(page)) page += "index.html";
  var suite = location.search + location.hash;
  var urlV4 = racine + page + suite;
  var urlV5 = racine + "v5/" + page + suite;

  var css =
    "#kraon-apercu{all:initial;position:fixed;z-index:2147483647;right:calc(12px + env(safe-area-inset-right));" +
    "bottom:calc(12px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;" +
    "box-sizing:border-box;height:38px;padding:2px 3px 2px 12px;background:#0B0D10;color:#F4F6F8;border:1px solid #C6FF00;" +
    "border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.35);" +
    "font:600 13px/1 system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}" +
    "#kraon-apercu *{box-sizing:border-box;font:inherit;margin:0}" +
    "#kraon-apercu .k-mention{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#C6FF00;white-space:nowrap}" +
    "#kraon-apercu .k-choix{display:flex;height:32px;padding:2px;border-radius:999px;background:#22262C}" +
    "#kraon-apercu .k-choix a,#kraon-apercu .k-choix span{display:flex;align-items:center;justify-content:center;height:28px;" +
    "padding:0 11px;border-radius:999px;white-space:nowrap;text-decoration:none;color:#F4F6F8;cursor:pointer}" +
    "#kraon-apercu .k-choix span{background:#C6FF00;color:#0B0D10;cursor:default}" +
    "#kraon-apercu .k-choix a:hover{background:#3A4049}" +
    "#kraon-apercu .k-choix a:focus-visible{outline:2px solid #C6FF00;outline-offset:2px}" +
    "@media print{#kraon-apercu{display:none}}";

  function construire() {
    var style = document.createElement("style");
    style.id = "kraon-apercu-style";
    style.textContent = css;
    document.head.appendChild(style);

    var nav = document.createElement("nav");
    nav.id = "kraon-apercu";
    nav.setAttribute("aria-label", "Aperçu KRAON : choix de la version du site");
    function choix(libelle, url, actif) {
      if (actif) return '<span aria-current="page">' + libelle + "</span>";
      return '<a href="' + url + '">' + libelle + "</a>";
    }
    nav.innerHTML =
      '<span class="k-mention">Aperçu KRAON</span>' +
      '<span class="k-choix" role="group">' +
      choix("Version 4", urlV4, !enV5) + choix("Version 5", urlV5, enV5) +
      "</span>";
    document.body.appendChild(nav);

    // Au-dessus de la barre d'actions fixe du bas (téléphone) quand elle est affichée.
    var barre = document.querySelector(".actions-bas");
    function placer() {
      var h = 0;
      if (barre && getComputedStyle(barre).display !== "none" && getComputedStyle(barre).position === "fixed") {
        h = barre.getBoundingClientRect().height;
      }
      // la hauteur mesurée inclut déjà la marge de sécurité du bas de l'écran
      nav.style.bottom = h ? (Math.round(h) + 8) + "px" : "";
    }
    placer();
    window.addEventListener("resize", placer);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", construire);
  else construire();
})();
