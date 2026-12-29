/*!
 * Blue Peter Marine: French texts for the RCD Navigator checklists.
 * Needs bpm-i18n.js first (the EN | FR button). English stays the source in the page.
 *
 * The checklists build their texts in script, so this file translates what is on the screen:
 * every text is looked up in the word list of the page and replaced; nothing is stored in French.
 * Answers, notes, saved files and the IMCI workbook filler therefore work the same in both languages.
 *
 *   BPMFr.add({ "English text": "Texte français", "Required {1} l/h": "Requis : {1} l/h" })
 *   {1} {2} ...  a number        {a} {b} ...  any text (names typed in by the client)
 * A text that is not in the list stays in English and is noted in BPMFr.missing (used by the test).
 */
(function (root) {
  "use strict";
  var I = root.BPMI18n; if (!I) return;
  var exact = {}, tpl = [], cache = {}, missing = {};
  var ATTRS = ["placeholder", "title", "alt", "aria-label"];
  function norm(s) { return s.replace(/[\s\u00A0\u202F]+/g, " ").trim(); }
  function add(list) {
    for (var en in list) {
      var k = norm(en);
      if (!/\{\w\}/.test(k)) { exact[k] = list[en]; continue; }
      var names = [];
      var re = k.split(/(\{\w\})/).map(function (p) {
        var m = /^\{(\w)\}$/.exec(p);
        if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        names.push(m[1]);
        return /\d/.test(m[1]) ? "([\u2212-]?\\d[\\d ]*(?:[.,]\\d+)?|\u2014)" : "((?:(?!\\. ).)+?)";
      }).join("");
      tpl.push({ re: new RegExp("^" + re + "$"), names: names, fr: list[en], loose: /\{[a-z]\}/.test(k) });
    }
    tpl.sort(function (a, b) { return a.loose - b.loose; });
    cache = {};
  }
  function one(s) {
    if (Object.prototype.hasOwnProperty.call(exact, s)) return exact[s];
    var spare = null;   /* a pattern whose filled-in words have no French is only used when no better one fits */
    for (var i = 0; i < tpl.length; i++) {
      var m = tpl[i].re.exec(s); if (!m) continue;
      var v = {}, all = true;
      tpl[i].names.forEach(function (n, j) { if (/\d/.test(n)) v[n] = m[j + 1]; else { v[n] = one(m[j + 1]); if (v[n] === null) { all = false; v[n] = m[j + 1]; } } });
      var out = tpl[i].fr.replace(/\{(\w)\}/g, function (x, n) { return v[n] != null ? v[n] : x; });
      if (all) return out;
      if (spare === null) spare = out;
    }
    return spare;
  }
  /* French spacing that must not break over a line */
  function nb(s) { return s.replace(/ ([?:;!%\u00BB])/g, "\u00A0$1").replace(/\u00AB /g, "\u00AB\u00A0").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00A0"); }
  /* whole text first; otherwise sentence by sentence, the longest known run first */
  function tr(s) {
    var k = norm(s);
    if (!k || !/^e\.g\./.test(k) && !/[A-Za-z]{2}/.test(k.replace(/\{\{[^}]*\}\}/g, "").replace(/^ISO [\d-]+$/, "").replace(/\b(mm|min|kg|kN|kPa|bar|ln|mML|mMBP|LC|LH)\b/g, ""))) return null;   /* only numbers and units */
    if (Object.prototype.hasOwnProperty.call(cache, k)) return cache[k];
    var out = one(k);
    if (out === null) {
      var parts = k.split(/(?<=[.:;?!)]) (?=\S)| (?=\u00B7 )|(?<=\u00B7) /), res = [], i = 0;
      while (i < parts.length && parts.length > 1) {
        var hit = null, j;
        for (j = parts.length; j > i; j--) {
          var run = parts.slice(i, j).join(" ");
          hit = /[A-Za-z]{2}/.test(run) ? one(run) : run;
          if (hit !== null) break;
        }
        if (hit === null) { res = null; break; }
        res.push(hit); i = j;
      }
      out = res && res.length ? res.join(" ") : null;
    }
    if (out === null) missing[k] = 1; else out = nb(out);
    return (cache[k] = out);
  }
  /* drawings (animations): a longer French text gets a slightly smaller letter so it stays in its place */
  function fit(p, en, fr) {
    if (!p.namespaceURI || p.namespaceURI.indexOf("svg") < 0) return;
    if (p.__fs === undefined) { p.__fs = p.style.fontSize || ""; p.__px = parseFloat(getComputedStyle(p).fontSize) || 12; }
    var r = fr.trim().length / Math.max(1, en.trim().length);
    p.style.fontSize = r > 1.2 ? (p.__px * Math.max(0.74, 1.2 / r)).toFixed(1) + "px" : p.__fs;
  }
  function unfit(p) { if (p && p.__fs !== undefined) p.style.fontSize = p.__fs; }
  function text(n) {
    var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.nodeName)) return;
    if (p.closest && p.closest(".bpm-lang,[data-nofr],#bpm-wm-print,#bpm-wm-screen,#bpm-wm-tag,#micPrint")) return;
    if (n.__fr !== undefined && n.nodeValue === n.__fr) return;
    var en = n.nodeValue, fr = tr(en);
    if (fr === null) { n.__fr = undefined; unfit(p); return; }
    if (p.nodeName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", p.value);   /* the answer behind a translated choice stays the English one: saved files and calculations do not change */
    var a = /^\s*/.exec(en)[0], z = /\s*$/.exec(en)[0];
    if (/'$/.test(fr)) z = "";   /* l' + étape */
    if (/^[;:]/.test(fr) && !a) a = "\u00A0";
    n.__en = en; n.__fr = a + fr + z; fit(p, en, n.__fr); n.nodeValue = n.__fr;
  }
  function attrs(e) {
    if (e.closest(".bpm-lang,[data-nofr]")) return;
    ATTRS.forEach(function (a) {
      var v = e.getAttribute(a); if (!v) return;
      var o = e.__frA || (e.__frA = {});
      if (o[a] && o[a][1] === v) return;
      var fr = tr(v); if (fr === null) return;
      o[a] = [v, fr]; e.setAttribute(a, fr);
    });
  }
  var SEL = "[placeholder],[title],[alt],[aria-label]";
  function walk(node) {
    if (node.nodeType === 3) return text(node);
    if (node.nodeType !== 1) return;
    if (node.matches(SEL)) attrs(node);
    node.querySelectorAll(SEL).forEach(attrs);
    var w = document.createTreeWalker(node, 4), n, l = [];
    while ((n = w.nextNode())) l.push(n);
    l.forEach(text);
  }
  function back(doc) {
    var w = document.createTreeWalker(doc.body, 4), n;
    while ((n = w.nextNode())) if (n.__fr !== undefined && n.nodeValue === n.__fr) { n.nodeValue = n.__en; n.__fr = undefined; unfit(n.parentNode); }
    doc.querySelectorAll(SEL).forEach(function (e) {
      var o = e.__frA; if (!o) return;
      for (var a in o) if (e.getAttribute(a) === o[a][1]) e.setAttribute(a, o[a][0]);
      e.__frA = null;
    });
  }
  var title = null;
  function run(lang) {
    /* French button words are longer: tighter side padding in the animations' button row */
    root.document.documentElement.classList.toggle("bpm-fr", lang === "fr");
    if (title === null) title = document.title;
    if (lang === "fr") { walk(document.body); document.title = tr(title) || title; }
    else { back(document); document.title = title; }
    document.querySelectorAll("iframe[data-fr]").forEach(frame);
  }
  /* a drawing tool inside the page (iframe data-fr, same site) follows the same button */
  function frame(f) {
    var d = null; try { d = f.contentDocument; } catch (e) {}
    if (!d || !d.body) return;
    if (I.lang === "fr") { walk(d.body); watch(d.body); } else back(d);
  }
  function watch(body) {
    if (body.__bpmFr) return; body.__bpmFr = true;
    new MutationObserver(function (ms) {
      if (I.lang !== "fr") return;
      ms.forEach(function (m) {
        if (m.type === "childList") m.addedNodes.forEach(walk);
        else if (m.type === "characterData") text(m.target);
        else attrs(m.target);
      });
    }).observe(body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  /* messages of more than one line keep their lines when every line is known */
  function say(m) {
    if (m.indexOf("\n") < 0) return tr(m) || m;
    var all = true, l = m.split("\n").map(function (x) { var f = tr(x); if (f === null && /[A-Za-z]{2}/.test(x)) all = false; return f === null ? x : f; });
    return all ? l.join("\n") : (tr(m) || l.join("\n"));
  }
  ["alert", "confirm"].forEach(function (f) {
    var o = root[f]; if (!o) return;
    root[f] = function (m) { return o.call(root, I.lang === "fr" ? say(String(m)) : m); };
  });
  root.BPMFr = { add: add, missing: missing, tr: tr };

  function start() {
    var css = document.createElement("style");
    css.textContent = ".bpm-fr .ctrl{padding-left:7px!important;padding-right:7px!important}.bpm-fr .szbtn{padding-left:7px!important;padding-right:7px!important}";
    document.head.appendChild(css);
    run(I.lang);
    I.onChange(run);
    watch(document.body);
    document.querySelectorAll("iframe[data-fr]").forEach(function (f) { f.addEventListener("load", function () { frame(f); }); });
  }

  /* texts that all test animations share */
  add({
    "BLUE PETER MARINE": "BLUE PETER MARINE", "CE inspection and marine surveys · www.ceinspector.com": "Inspection CE et expertises maritimes · www.ceinspector.com",
    "Back": "Retour", "Next": "Suivant", "Previous step": "Étape précédente", "Next step": "Étape suivante", "Play": "Lecture", "Pause": "Pause", "Start again": "Recommencer",
    "Step {1} of {2}": "Étape {1} sur {2}", "The test, step by step": "L'essai, étape par étape", "SURVEYOR": "EXPERT", "PASS": "RÉUSSI", "PASS IF": "RÉUSSI SI", "Pass if": "Réussi si",
    "RESULT": "RÉSULTAT", "Record the result": "Consigner le résultat", "Pass and record": "Réussi, à consigner", "BEFORE YOU START": "AVANT DE COMMENCER", "HELM": "BARRE",
    "SEEN FROM ABOVE": "VU DE DESSUS", "WIND": "VENT", "HEEL": "GÎTE", "waterline": "flottaison", "CAUTION": "ATTENTION", "RECORDED": "CONSIGNÉ"
  });
  /* texts that all checklists share */
  add({
    "This boat: {a}, LH {1} m": "Ce bateau : {a}, LH {1} m", "This boat: {a}, category {c}.": "Ce bateau : {a}, catégorie {c}.", "This boat: {a}.": "Ce bateau : {a}.",
    "This boat: type not filled in.": "Ce bateau : type non renseigné.", ", category {c}.": ", catégorie {c}.", "OK": "OK",
    "Does this checklist apply?": "Cette liste de contrôle s'applique-t-elle ?", "in scope": "couvert", "over 24 m: not covered": "plus de 24 m : non couvert",
    "Open the owner's manual template": "Ouvrir le modèle de manuel du propriétaire", "Fill in LH in": "Renseignez LH à l'",
    "Status: IMCI list of harmonised standards (imci.org/24), checked {1} December 2026.": "Statut : liste IMCI des normes harmonisées (imci.org/24), vérifiée le {1} décembre 2026.",
    "This file could not be read as a saved steering checklist.": "Ce fichier n'a pas pu être lu comme liste de contrôle enregistrée.",
    "Close": "Fermer", "Close this checklist (your answers are saved)": "Fermer cette liste de contrôle (vos réponses sont enregistrées)",
    "Yes": "Oui", "No": "Non", "Select": "Sélectionner", "Complies": "Conforme", "To do": "À faire", "N/A": "N/A", "Open": "Non traité",
    "Note": "Remarque", "Export": "Exporter", "Import": "Importer", "Load boat data file": "Charger un fichier de données du bateau",
    "Print / PDF": "Imprimer / PDF", "Reset": "Réinitialiser", "Saved in this browser": "Enregistré dans ce navigateur",
    "Not saved here — use Export": "Non enregistré ici : utilisez Exporter",
    "Your note, e.g. document name or photo number": "Votre remarque, p. ex. nom du document ou numéro de photo",
    "For your boat:": "Pour votre bateau :", "not applicable to this boat.": "sans objet pour ce bateau.", "Not applicable": "Sans objet",
    "All parts": "Toutes les parties", "Show all items": "Afficher tous les points", "Show only what applies": "Afficher seulement les points applicables",
    "Hide answered": "Masquer les points traités", "Show answered": "Afficher les points traités",
    "{1} item": "{1} point", "{1} items": "{1} points", "test on the boat": "essai sur le bateau",
    "Project": "Projet", "Model": "Modèle", "Type of boat": "Type de bateau", "Hull length LH": "Longueur de coque LH",
    "Design category": "Catégorie de conception", "not filled in": "non renseigné", "type not filled in": "type non renseigné",
    "Motor boat, monohull": "Bateau à moteur, monocoque", "Motor boat, multihull": "Bateau à moteur, multicoque",
    "Sailing monohull": "Voilier monocoque", "Sailing multihull": "Voilier multicoque", "Inflatable boat": "Bateau pneumatique",
    "step 1 \"Your boat\"": "étape 1 « Votre bateau »", "Your boat": "Votre bateau", "Who does what": "Qui fait quoi",
    "Worked out for your boat": "Calculé pour votre bateau", "Boat builder": "Constructeur du bateau", "Record": "Enregistrement",
    "Checked by": "Vérifié par", "Date": "Date", "Harmonised:": "Harmonisée :",
    "← Back to the RCD Navigator": "← Retour au RCD Navigator", "Blue Peter Marine logo": "Logo Blue Peter Marine",
    "Blue Peter Marine · CE & Marine Survey": "Blue Peter Marine · CE et expertise maritime",
    "Manufacturer's record, prepared and completed by the manufacturer. Not an inspection report.": "Document du fabricant, établi et rempli par le fabricant. Ceci n'est pas un rapport d'inspection.",
    "Taken from your RCD Navigator boat data. To change it, go to": "Repris des données de votre bateau dans le RCD Navigator. Pour les modifier, allez à l'",
    "Taken from a loaded boat data file. To change it, change step 1 \"Your boat\" in the RCD Navigator and load the file again.": "Repris d'un fichier de données du bateau. Pour les modifier, changez l'étape 1 « Votre bateau » dans le RCD Navigator, puis rechargez le fichier.",
    "No RCD Navigator boat data found in this browser. Fill in": "Aucune donnée du bateau du RCD Navigator trouvée dans ce navigateur. Remplissez l'",
    ", or use": ", ou utilisez", "below.": "ci-dessous.",
    "This is not an RCD Navigator boat data file.": "Ce fichier n'est pas un fichier de données du bateau du RCD Navigator.",
    "Our checklists are based on harmonised EN ISO standards and paraphrase their requirements. They do not replace the standards. For the full text, please obtain the standards from your national standards body or from ISO. ISO and EN standards are copyright of ISO, CEN and their national members.": "Nos listes de contrôle s'appuient sur les normes EN ISO harmonisées et en reformulent les exigences. Elles ne remplacent pas les normes. Pour le texte complet, procurez-vous les normes auprès de votre organisme national de normalisation ou de l'ISO. Les normes ISO et EN sont protégées par le droit d'auteur de l'ISO, du CEN et de leurs membres nationaux.",
    "The values under \"For your boat\" and \"Worked out for your boat\" are calculated from your boat data and your answers above.": "Les valeurs sous « Pour votre bateau » et « Calculé pour votre bateau » sont calculées à partir des données de votre bateau et de vos réponses ci-dessus."
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})(window);
