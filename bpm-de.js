/*!
 * Blue Peter Marine: German texts for the RCD Navigator checklists.
 * Needs bpm-i18n.js first (the EN | FR | DE button). English stays the source in the page.
 *
 * The checklists build their texts in script, so this file translates what is on the screen:
 * every text is looked up in the word list of the page and replaced; nothing is stored in German.
 * Answers, notes, saved files and the IMCI workbook filler therefore work the same in both languages.
 *
 *   BPMDe.add({ "English text": "Deutscher Text", "Required {1} l/h": "Erforderlich: {1} l/h" })
 *   {1} {2} ...  a number        {a} {b} ...  any text (names typed in by the client)
 * A text that is not in the list stays in English and is noted in BPMDe.missing (used by the test).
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
    var spare = null;   /* a pattern whose filled-in words have no German is only used when no better one fits */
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
  /* no line break inside large numbers and "z. B." */
  function nb(s) { return s.replace(/z\. B\./g, "z.\u00A0B.").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00A0"); }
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
  /* drawings (animations): a longer German text gets a slightly smaller letter so it stays in its place */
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
    if (n.__de !== undefined && n.nodeValue === n.__de) return;
    var en = n.nodeValue, fr = tr(en);
    if (fr === null) { n.__de = undefined; unfit(p); return; }
    if (p.nodeName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", p.value);   /* the answer behind a translated choice stays the English one: saved files and calculations do not change */
    var a = /^\s*/.exec(en)[0], z = /\s*$/.exec(en)[0];
    if (/^[A-Za-zÄÖÜäöü(]/.test(fr) && /^[,.;:]/.test(en)) a = " ";   /* a word where English has a comma */
    n.__enDe = en; n.__de = a + fr + z; fit(p, en, n.__de); n.nodeValue = n.__de;
  }
  function attrs(e) {
    if (e.closest(".bpm-lang,[data-nofr]")) return;
    ATTRS.forEach(function (a) {
      var v = e.getAttribute(a); if (!v) return;
      var o = e.__deA || (e.__deA = {});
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
    while ((n = w.nextNode())) if (n.__de !== undefined && n.nodeValue === n.__de) { n.nodeValue = n.__enDe; n.__de = undefined; unfit(n.parentNode); }
    doc.querySelectorAll(SEL).forEach(function (e) {
      var o = e.__deA; if (!o) return;
      for (var a in o) if (e.getAttribute(a) === o[a][1]) e.setAttribute(a, o[a][0]);
      e.__deA = null;
    });
  }
  var title = null;
  function run(lang) {
    /* German button words are longer: tighter side padding in the animations' button row */
    root.document.documentElement.classList.toggle("bpm-de", lang === "de");
    if (title === null) title = document.title;
    if (lang === "de") { walk(document.body); document.title = tr(title) || title; }
    else { back(document); document.title = title; }
    document.querySelectorAll("iframe[data-fr]").forEach(frame);
  }
  /* a drawing tool inside the page (iframe data-fr, same site) follows the same button */
  function frame(f) {
    var d = null; try { d = f.contentDocument; } catch (e) {}
    if (!d || !d.body) return;
    if (I.lang === "de") { walk(d.body); watch(d.body); } else back(d);
  }
  function watch(body) {
    if (body.__bpmDe) return; body.__bpmDe = true;
    new MutationObserver(function (ms) {
      if (I.lang !== "de") return;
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
    root[f] = function (m) { return o.call(root, I.lang === "de" ? say(String(m)) : m); };
  });
  root.BPMDe = { add: add, missing: missing, tr: tr };

  function start() {
    var css = document.createElement("style");
    css.textContent = ".bpm-de .ctrl{padding-left:7px!important;padding-right:7px!important}.bpm-de .szbtn{padding-left:7px!important;padding-right:7px!important}";
    document.head.appendChild(css);
    run(I.lang);
    I.onChange(run);
    watch(document.body);
    document.querySelectorAll("iframe[data-fr]").forEach(function (f) { f.addEventListener("load", function () { frame(f); }); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})(window);
/* German texts that all test animations share */
BPMDe.add({
"BLUE PETER MARINE":"BLUE PETER MARINE","CE inspection and marine surveys · www.ceinspector.com":"CE-Inspektion und Bootsgutachten · www.ceinspector.com",
"Back":"Zurück","Next":"Weiter","Previous step":"Vorheriger Schritt","Next step":"Nächster Schritt","Play":"Abspielen","Pause":"Pause","Start again":"Neu starten",
"Step {1} of {2}":"Schritt {1} von {2}","The test, step by step":"Die Prüfung, Schritt für Schritt","SURVEYOR":"GUTACHTER","PASS":"BESTANDEN","PASS IF":"BESTANDEN, WENN","Pass if":"Bestanden, wenn",
"RESULT":"ERGEBNIS","Record the result":"Ergebnis festhalten","Pass and record":"Bestanden, festhalten","BEFORE YOU START":"VOR DEM START","HELM":"STEUERSTAND",
"SEEN FROM ABOVE":"DRAUFSICHT","WIND":"WIND","HEEL":"KRÄNGUNG","waterline":"Wasserlinie","CAUTION":"ACHTUNG","RECORDED":"FESTGEHALTEN"
});
/* German texts that all checklists share */
BPMDe.add({
"This boat: {a}, LH {1} m":"Dieses Boot: {a}, LH {1} m","This boat: {a}, category {c}.":"Dieses Boot: {a}, Kategorie {c}.","This boat: {a}.":"Dieses Boot: {a}.",
"This boat: type not filled in.":"Dieses Boot: Bootstyp nicht ausgefüllt.",", category {c}.":", Kategorie {c}.","OK":"OK",
"Does this checklist apply?":"Ist diese Checkliste anwendbar?","in scope":"im Anwendungsbereich","over 24 m: not covered":"über 24 m: nicht abgedeckt",
"Open the owner's manual template":"Vorlage für das Eignerhandbuch öffnen","Fill in LH in":"LH ausfüllen in",
"Status: IMCI list of harmonised standards (imci.org/24), checked {1} December 2026.":"Stand: IMCI-Liste der harmonisierten Normen (imci.org/24), geprüft am {1}. Dezember 2026.",
"Close":"Schließen","Close this checklist (your answers are saved)":"Diese Checkliste schließen (Ihre Antworten sind gespeichert)",
"Yes":"Ja","No":"Nein","Select":"Auswählen","Complies":"Erfüllt","To do":"Zu erledigen","N/A":"N/A","Open":"Offen",
"Note":"Anmerkung","Export":"Exportieren","Import":"Importieren","Load boat data file":"Bootsdatei laden",
"Print / PDF":"Drucken / PDF","Reset":"Zurücksetzen","Saved in this browser":"In diesem Browser gespeichert",
"Not saved here — use Export":"Hier nicht gespeichert: bitte exportieren",
"Your note, e.g. document name or photo number":"Ihre Anmerkung, z. B. Dokumentname oder Fotonummer",
"For your boat:":"Für Ihr Boot:","not applicable to this boat.":"für dieses Boot nicht zutreffend.","Not applicable":"Nicht zutreffend",
"All parts":"Alle Teile","Show all items":"Alle Punkte anzeigen","Show only what applies":"Nur zutreffende Punkte anzeigen",
"Hide answered":"Beantwortete ausblenden","Show answered":"Beantwortete anzeigen",
"{1} item":"{1} Punkt","{1} items":"{1} Punkte","test on the boat":"Prüfung am Boot",
"Project":"Projekt","Model":"Modell","Type of boat":"Bootstyp","Hull length LH":"Rumpflänge LH",
"Design category":"Entwurfskategorie","not filled in":"nicht ausgefüllt","type not filled in":"Bootstyp nicht ausgefüllt",
"Motor boat, monohull":"Motorboot, Einrumpf","Motor boat, multihull":"Motorboot, Mehrrumpf",
"Sailing monohull":"Segelboot, Einrumpf","Sailing multihull":"Segelboot, Mehrrumpf","Inflatable boat":"Aufblasbares Boot",
"step 1 \"Your boat\"":"Schritt 1 „Ihr Boot“","Your boat":"Ihr Boot","Who does what":"Wer macht was",
"Worked out for your boat":"Für Ihr Boot berechnet","Boat builder":"Bootshersteller","Record":"Nachweis",
"Checked by":"Geprüft von","Date":"Datum","Harmonised:":"Harmonisiert:",
"← Back to the RCD Navigator":"← Zurück zum RCD Navigator","Blue Peter Marine logo":"Logo Blue Peter Marine",
"Blue Peter Marine · CE & Marine Survey":"Blue Peter Marine · CE und Bootsgutachten",
"Manufacturer's record, prepared and completed by the manufacturer. Not an inspection report.":"Unterlage des Herstellers, vom Hersteller erstellt und ausgefüllt. Kein Inspektionsbericht.",
"Taken from your RCD Navigator boat data. To change it, go to":"Aus Ihren Bootsdaten im RCD Navigator übernommen. Ändern können Sie sie in",
"Taken from a loaded boat data file. To change it, change step 1 \"Your boat\" in the RCD Navigator and load the file again.":"Aus einer geladenen Bootsdatei übernommen. Zum Ändern Schritt 1 „Ihr Boot“ im RCD Navigator anpassen und die Datei neu laden.",
"No RCD Navigator boat data found in this browser. Fill in":"Keine Bootsdaten des RCD Navigator in diesem Browser gefunden. Füllen Sie",
", or use":"aus oder nutzen Sie","below.":"unten.",
"This is not an RCD Navigator boat data file.":"Dies ist keine Bootsdatei des RCD Navigator.",
"Our checklists are based on harmonised EN ISO standards and paraphrase their requirements. They do not replace the standards. For the full text, please obtain the standards from your national standards body or from ISO. ISO and EN standards are copyright of ISO, CEN and their national members.":"Unsere Checklisten beruhen auf harmonisierten EN-ISO-Normen und geben deren Anforderungen in eigenen Worten wieder. Sie ersetzen die Normen nicht. Den vollständigen Text erhalten Sie bei Ihrer nationalen Normungsorganisation oder bei ISO. ISO- und EN-Normen sind urheberrechtlich geschützt durch ISO, CEN und deren nationale Mitglieder.",
"The values under \"For your boat\" and \"Worked out for your boat\" are calculated from your boat data and your answers above.":"Die Werte unter „Für Ihr Boot“ und „Für Ihr Boot berechnet“ werden aus Ihren Bootsdaten und Ihren Antworten oben berechnet."
});
