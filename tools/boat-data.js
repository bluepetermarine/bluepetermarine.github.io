/*!
 * Blue Peter Marine — RCD Navigator Boat Data Sheet engine
 * One shared data set per boat, entered once in step 1 of the RCD Navigator (rcd-navigator.html#setup),
 * read by every RCD Navigator tool that needs it.
 *
 * Single source of truth:
 *   TOOLS  — the tools that take boat data, in Annex I.A essential requirement order
 *   FIELDS — every shared input, with the tools (and page elements) that use it
 *
 * To connect a new tool: add it to TOOLS, add or extend FIELDS[].use with the
 * page's element selector, and include this script on the tool page:
 *   <script src="https://bluepetermarine.github.io/tools/boat-data.js"></script>
 */
(function (root) {
  "use strict";

  var SITE = "https://bluepetermarine.github.io/";
  var STORE_KEY = "bpm.boatdata.v1";
  var SHEET = SITE + "rcd-navigator.html#setup";   /* step 1 "Your boat"; the separate boat-data-sheet.html was retired */

  /* ---------- Tools, in essential requirement order ---------- */
  var TOOLS = [
    { id: "win",       esr: "2.1",   title: "Watercraft identification", tool: "WIN generator",                     pages: ["tools/win-generator.html"] },
    { id: "plate",     esr: "2.2",   title: "Builder's plate",           tool: "Builder's plate checklist (ISO 14945)", pages: ["iso14945-checklist.html", "iso14945_plate.html"] },
    { id: "reboard",   esr: "2.3",   title: "Falling overboard and reboarding", tool: "ISO 15085 falling overboard and reboarding checklist", pages: ["iso15085-checklist.html"] },
    { id: "vis",       esr: "2.4",   title: "Visibility from the main steering position", tool: "ISO 11591 field of vision checklist", pages: ["iso11591-checklist.html"] },
    { id: "maxload",   esr: "3.2",   title: "Stability, freeboard and maximum load", tool: "Maximum load worksheet (ISO 12217)", pages: ["max-load-worksheet.html", "iso14946-checklist.html"], master: true },
    { id: "window",    esr: "3.4",   title: "Openings in hull, deck and superstructure", tool: "Windows, portlights and hatches checklist", pages: ["iso12216-checklist.html"] },
    { id: "bilge",     esr: "3.5",   title: "Bilge pumping",             tool: "Bilge pumping checklist (ISO 15083)", pages: ["iso15083-checklist.html"] },
    { id: "footbasin", esr: "3.5",   title: "Flooding",                  tool: "Cockpit and recess draining checklist",     pages: ["iso11812-checklist.html"] },
    { id: "cleat",     esr: "3.9",   title: "Anchoring, mooring and towing", tool: "ISO 15084 strong points checklist", pages: ["iso15084-checklist.html", "iso15084_labels.html", "cleat-checklist.html"] },
    { id: "avoid",     esr: "4",     title: "Handling characteristics",  tool: "ISO 11592-2 manoeuvring and maximum power checklist",   pages: ["iso11592-2-checklist.html", "iso11592-1-checklist.html"] },
    { id: "fuel",      esr: "5.2",   title: "Fuel system and fuel tanks", tool: "ISO 21487 fuel tank checklist",   pages: ["iso21487-checklist.html", "iso21487-petrol-metallic-tank-checklist.html", "iso21487-diesel-metallic-tank-checklist.html", "tools/iso21487-diesel-nonmetallic-tank.html", "iso21487-petrol-nonmetallic-tank-checklist.html"], open: "fuel-tank-tests.html" },
    { id: "cable",     esr: "5.3",   title: "Electrical system",         tool: "Electrical systems checklist", pages: ["iso13297-checklist.html"] },
    { id: "vdrop",     esr: "5.3",   title: "Electrical system",         tool: "Voltage drop calculator",           pages: ["tools/voltage_drop_calculator.html"] },
    { id: "vent",      esr: "5.5",   title: "Gas system",                tool: "ISO 10239 LPG ventilation calculator", pages: ["ventilation-checklist.html"] }
  ];

  /* ---------- value converters used when a tool needs a different format ---------- */
  var PROP_AVOID = { outboard: "Outboard Motor", sterndrive: "Sterndrive (I/O)", sterndrive_ie: "Sterndrive (I/O)", inboard_prop: "Inboard with Propeller", inboard_shaft: "Inboard with Shaft Drive", waterjet: "Waterjet", pod: "Pod Drive", other: "Other" };
  var conv = {
    yy:        function (v) { v = String(v).trim(); return v.length >= 2 ? v.slice(-2) : v; },
    mToMm:     function (v) { var n = parseFloat(v); return isNaN(n) ? "" : String(Math.round(n * 1000)); },
    catLong:   function (v) { return v; },
    dcText:    function (v) { return v + "V DC"; },
    windowHull:function (v) { return (v === "motor" || v === "motor_multi" || v === "inflatable") ? "Motor" : (v ? "Sail" : ""); },
    bilgeHull: function (v) { return { motor: "Motor boat", motor_multi: "Motor boat", sail_mono: "Sailing monohull", sail_multi: "Sailing multihull" }[v] || ""; },
    footHull:  function (v) { return v === "sail_mono" ? "Sailing monohull" : (v ? "Non-sailing" : ""); },
    avoidProp: function (v) { return PROP_AVOID[v] || ""; },
    sailNon:   function (v) { return (v === "sail_mono" || v === "sail_multi") ? "sailing" : (v ? "nonsailing" : ""); },
    isMulti:   function (v) { return (v === "sail_multi" || v === "motor_multi") ? "1" : ""; }
  };

  /*
   * FIELDS — listed in the order the essential requirements first need them.
   * use: [toolId, selector, converter?, matchMode?, pageDefault?]
 *   pageDefault: a starting value the tool page puts in the field itself; it may be replaced
 *   selector null: the tool page reads the boat data itself (builder's plate generator)
   *   matchMode for selects: "cat" (A–D design category), "country" (text holds "(XX)"), "start" (option text starts with value)
   * core: true fields apply to every tool and always show.
 * optional: true fields do not count towards a tool being complete.
   */
  var FIELDS = [
    { key: "projectNumber", label: "Project number", type: "text", core: true, hint: "Used to file your data and on every report",
      use: [["win", "#projectNumber"], ["maxload", "#projectNumber"], ["avoid", "#projectNumber"], ["fuel", "#projectNumber"], ["cable", "#projectNumber"], ["vent", "#projectNumber"]] },
    { key: "manufacturer", label: "Manufacturer", type: "text", core: true, hint: "Registered name or trade mark",
      use: [["plate", null], ["reboard", "#craftManufacturer"], ["vis", "#mfr"], ["maxload", "#manufacturer"], ["window", "#proj-manufacturer"], ["footbasin", "#manufacturer"]] },
    { key: "model", label: "Model name", type: "text", core: true, hint: "Model designation, for example Voyager 650",
      use: [["plate", null], ["reboard", "#craftName"], ["vis", "#name"], ["maxload", "#model"], ["window", "#proj-model"], ["bilge", "#vessel"], ["footbasin", "#modelName"], ["cleat", "#vesselName"]] },
    { key: "designCategory", label: "Design category", type: "select", core: true, esr: "1",
      options: [["A", "A — Ocean"], ["B", "B — Offshore"], ["C", "C — Inshore"], ["D", "D — Sheltered waters"]],
      hint: "Highest design category claimed",
      use: [["reboard", "input[name=designCat]"], ["maxload", "#designCategory", null, "cat"], ["window", "#proj-cat", null, "cat"], ["bilge", "#category", null, "cat"], ["footbasin", "#designCategory", null, "cat"], ["cleat", "#designCategory", null, "cat"]] },
    { key: "boatType", label: "Type of boat", type: "select",
      options: [["motor", "Motor boat, monohull"], ["motor_multi", "Motor boat, multihull (power catamaran)"], ["sail_mono", "Sailing monohull"], ["sail_multi", "Sailing multihull"], ["inflatable", "Inflatable boat or RIB"]],
      use: [["reboard", "input[name=boatType]", "sailNon"], ["reboard", "#isMultihull", "isMulti"], ["maxload", "#boatType"], ["window", "#proj-craft", "windowHull"], ["bilge", "#boattype", "bilgeHull"], ["footbasin", "#craftType", "footHull", "start"]] },
    { key: "engineFuel", label: "Propulsion engine", type: "select", core: true,
      options: [["none", "No engine (sail or paddle only)"], ["diesel", "Diesel"], ["petrol", "Petrol"], ["electric", "Electric"], ["hybrid", "Hybrid (diesel and electric)"], ["lpg", "LPG (gas) engine"]],
      hint: "The fuel of the propulsion engine(s). Decides which standards and requirements apply",
      use: [] },
    { key: "generator", label: "Generator on board", type: "select", core: true,
      options: [["none", "No generator"], ["diesel", "Diesel generator"], ["petrol", "Petrol generator"], ["lpg", "LPG generator"]],
      hint: "Also a small back-up generator, for example on an electric boat",
      use: [] },
    { key: "modelYear", label: "Model year", type: "number", hint: "The model year is the year the boat is intended to be placed on the market. The manufacturer gives it to the model (ISO 10087). It is the last part of the WIN and can differ from the year the boat is built: a boat built in October 2026 can be model year 2027. Four digits, for example 2027",
      use: [["win", "#modelYear", "yy"], ["reboard", "#modelYear"]] },

    /* ESR 2.1 */
    { key: "winCraftType", label: "Craft type for the WIN", type: "select",
      options: [["Monohull with Transom", "Monohull with transom"], ["Monohull without Transom", "Monohull without transom"], ["Catamaran", "Catamaran"], ["Trimaran", "Trimaran"], ["Inflatable Boat", "Inflatable boat"]],
      use: [["win", "#craftType", null, "start"]] },
    { key: "countryCode", label: "Manufacturer country code", type: "text", unit: "2 letters", hint: "ISO country code, for example ZA",
      use: [["win", "#countryCode", null, "country"]] },
    { key: "manufacturerCode", label: "Manufacturer code (MIC)", type: "text", unit: "3 characters",
      use: [["win", "#manufacturerCode"]] },
    { key: "serialNumber", label: "Hull serial number", type: "text", unit: "5 characters",
      use: [["win", "#serialNumber"]] },
    { key: "buildMonth", label: "Month of manufacture", type: "select",
      options: [["1","January"],["2","February"],["3","March"],["4","April"],["5","May"],["6","June"],["7","July"],["8","August"],["9","September"],["10","October"],["11","November"],["12","December"]],
      use: [["win", "#manufactureMonth", null, "month"]] },
    { key: "buildYear", label: "Year of manufacture", type: "number",
      use: [["win", "#manufactureYear"]] },

    /* ESR 2.2 */
    /* the address is entered in parts (as the DoC asks); contactAddress is put together from them
       in writeStore for the builder's plate and the owner's manual */
    { key: "mfrStreet", label: "Manufacturer street address", type: "text", hint: "Street and number only. Town, post code and country have their own fields",
      use: [["plate", null]] },
    { key: "mfrTown", label: "Manufacturer town", type: "text", use: [["plate", null]] },
    { key: "mfrPostCode", label: "Manufacturer post code", type: "text", use: [["plate", null]] },
    { key: "mfrCountry", label: "Manufacturer country", type: "text", hint: "Full country name, for example South Africa", use: [["plate", null]] },
    { key: "notifiedBody", label: "Notified body identification number", type: "text", optional: true, hint: "Only if a notified body is involved: its four-digit number, for example 0609",
      use: [["plate", null]] },

    /* project data for the Declaration of Conformity (RCD Navigator) */
    { key: "mfrOutsideEU", label: "Manufacturer located outside the EU", type: "select",
      options: [["no", "No, the manufacturer is in the EU"], ["yes", "Yes, outside the EU: an authorised representative is named"]],
      hint: "A manufacturer outside the EU names an authorised representative established in the EU (RCD Article 8)", use: [] },
    { key: "repName", label: "Authorised representative name", type: "text", use: [] },
    { key: "repStreet", label: "Authorised representative street address", type: "text", hint: "Street and number only", use: [] },
    { key: "repTown", label: "Authorised representative town", type: "text", use: [] },
    { key: "repPostCode", label: "Authorised representative post code", type: "text", use: [] },
    { key: "repCountry", label: "Authorised representative country", type: "text", hint: "An EU member state", use: [] },
    { key: "nbName", label: "Notified body name", type: "text", use: [] },
    { key: "nbStreet", label: "Notified body street address", type: "text", hint: "Street and number only", use: [] },
    { key: "nbTown", label: "Notified body town", type: "text", use: [] },
    { key: "nbPostCode", label: "Notified body post code", type: "text", use: [] },
    { key: "nbCountry", label: "Notified body country", type: "text", use: [] },
    { key: "deckType", label: "Deck", type: "select",
      options: [["full", "Fully enclosed"], ["part", "Partially protected"], ["open", "Open"]],
      hint: "Fully enclosed: a weathertight deck and superstructure over the whole boat. Partially protected: decked in part, for example a foredeck with an open cockpit. Open: no deck, or only small end decks", use: [] },
    { key: "integralExhaust", label: "Integral exhaust", type: "select",
      options: [["yes", "Yes"], ["no", "No"]],
      hint: "Integral exhaust means the exhaust gases leave through the engine or drive unit itself, usually through the propeller hub underwater: every outboard engine and sterndrives with through-prop exhaust. An inboard or sterndrive with a separate exhaust outlet in the hull or transom has no integral exhaust. Decides whether the boat builder has to assess noise (RCD Annex I.C)", use: [] },
    { key: "hullMaterial", label: "Hull construction material", type: "select",
      options: [["frp", "Moulded fibre reinforced plastic"], ["al", "Aluminium, aluminium alloys"], ["steel", "Steel, steel alloys"], ["wood", "Wood"], ["other", "Other"]], use: [] },
    { key: "hullMaterialOther", label: "Other hull material (specify)", type: "text", use: [] },
    { key: "module", label: "Module for design and construction assessment", type: "select",
      options: [["A", "A"], ["A1", "A1"], ["BC", "B+C"], ["BD", "B+D"], ["BE", "B+E"], ["BF", "B+F"], ["G", "G"], ["H", "H"]], use: [] },
    { key: "maxPersons", label: "Maximum number of persons", type: "number", unit: "persons", hint: "For the highest design category",
      use: [["plate", null], ["maxload", "#crewAdults"], ["vent", "#persons", null, null, "2"]] },
    { key: "maxLoad", label: "Maximum load for the builder's plate (mMBP)", type: "number", unit: "kg", hint: "ESR 3.6 and builder's plate: persons (75 kg each), personal effects, stores, cargo, portable tanks, dinghy and extra equipment, WITHOUT the contents of the fixed fuel and water tanks. For a correct calculation use the Maximum Load Worksheet (ESR 3.6)",
      use: [["plate", null]] },
    { key: "propulsion", label: "Engine installation", type: "select",
      options: [["none", "No engine"], ["outboard", "Outboard engine"], ["sterndrive", "Sterndrive, separate exhaust"], ["sterndrive_ie", "Sterndrive with integral exhaust (through the drive)"], ["inboard_prop", "Inboard with propeller"], ["inboard_shaft", "Inboard with shaft drive"], ["saildrive", "Sail-drive"], ["waterjet", "Waterjet"], ["pod", "Pod drive"], ["other", "Other"]],
      use: [["plate", null], ["avoid", "#propulsionType", "avoidProp"]] },
    { key: "engineCount", label: "Number of propulsion engines", type: "number", optional: true, hint: "1 for a single engine, 2 for twin engines",
      use: [] },
    { key: "maxPower", label: "Maximum rated engine power", type: "number", optional: true, hint: "Leave empty if there is no engine", unit: "kW",
      use: [["plate", null]] },

    /* ESR 2.3 */
    { key: "lh", label: "Length of hull, LH", type: "number", unit: "m", hint: "ISO 8666",
      use: [["reboard", "#lh"], ["vis", "#lh"], ["maxload", "#lh"], ["window", "#proj-lh", null, null, "12"], ["bilge", "#hulllen"], ["footbasin", "#hullLength", "mToMm"], ["cleat", "#hullLength"], ["avoid", "#hullLength"]] },
    { key: "maxSpeed", label: "Maximum speed", type: "number", unit: "knots",
      use: [["reboard", function (d) { return (d.boatType === "sail_mono" || d.boatType === "sail_multi") ? "" : "#maxSpeed"; }], ["avoid", "#maxSpeed"]] },

    { key: "lwl", label: "Length of waterline, LWL", type: "number", unit: "m", hint: "ISO 8666, boat upright at design trim. For a multihull, the longest individual hull. Not the LWL in the loaded arrival condition used by the Maximum Load Worksheet",
      use: [["cleat", "#waterlineLength"], ["avoid", "#waterlileLength"]] },
    { key: "beam", label: "Beam of hull, BH", type: "number", unit: "m", esr: "1", hint: "ISO 8666, for the Declaration of Conformity", use: [] },
    { key: "bcb", label: "Beam between hull centres, BCB", type: "number", unit: "m", hint: "Catamarans and trimarans only: transverse distance between the centres of buoyancy of the outer hulls (ISO 12217-2, 3.4.5). Decides whether the boat is assessed as a monohull (LH > 5 BCB)", use: [] },
    { key: "draught", label: "Maximum draught, Tmax", type: "number", unit: "m", esr: "1", hint: "ISO 8666, for the Declaration of Conformity", use: [] },

    /* ESR 3.9 */
    { key: "mldc", label: "Loaded displacement mass, mLDC", type: "number", unit: "kg", hint: "ISO 8666 and ISO 12217, maximum load condition: light craft plus the maximum load, WITH the fixed fuel and water tanks 95 % full (not the loaded arrival condition, tanks 10 %). For a correct calculation use the Maximum Load Worksheet (ESR 3.6)",
      use: [["cleat", "#loadedMass"]] },

    /* ESR 5.2 */
    { key: "tankManufacturer", label: "Fuel tank manufacturer", type: "text", optional: true, hint: "Only for a tank bought ready-made (off the shelf): the company that made it. Leave empty for a tank you build yourself", use: [["fuel", "#tankManufacturer"]] },
    { key: "tankModel", label: "Fuel tank model or type", type: "text", optional: true, hint: "Only for a tank bought ready-made (off the shelf): the model or type reference on the tank maker's Declaration of Conformity (ISO 21487). Leave empty for a tank you build yourself", use: [["fuel", "#tankModel"]] },
    { key: "tankMaterial", label: "Fuel tank material", type: "select",
      options: [["Aluminium alloy", "Metal: aluminium alloy"], ["Stainless steel", "Metal: stainless steel"], ["Copper", "Metal: copper, tin-coated inside"], ["Mild steel", "Metal: mild steel, hot-dip zinc-coated"], ["Aluminized steel", "Metal: aluminized steel"],
                ["hdpe", "Plastic: high-density polyethylene (HDPE), for example rotomoulded"], ["ldpe", "Plastic: low-density polyethylene (LDPE)"], ["frp", "Plastic: fibre-reinforced plastic (FRP / GRP), non-integral"], ["other-nm", "Other non-metallic"]],
      use: [["fuel", "#tankMaterial", null, "start"]] },
    { key: "tankCapacity", label: "Fuel tank capacity", type: "number", unit: "L", use: [["fuel", "#tankCapacity"]] },

    /* ESR 5.3 */
    { key: "dcVoltage", label: "DC system voltage", type: "select", unit: "V",
      options: [["12", "12 V DC"], ["24", "24 V DC"], ["48", "48 V DC"]],
      use: [["cable", "#systemVoltage", "dcText"], ["vdrop", "#vdc"]] },
    { key: "acPhase", label: "AC system", type: "select", optional: true,
      options: [["none", "No AC system"], ["single", "Single-phase AC"], ["three", "Three-phase AC"]],
      hint: "Three-phase installations can also use EN 60092-507", use: [["vdrop", null]] },
    { key: "acVoltage", label: "AC system voltage", type: "number", optional: true, unit: "V", hint: "Leave empty if there is no AC system",
      use: [["vdrop", "#vac", null, null, "230"]] },

    /* ESR 5.5 */
    { key: "lpgUnflued", label: "Unflued LPG appliances, total rating U", type: "number", unit: "kW", use: [["vent", "#unfluedRating", null, null, "0"]] },
    { key: "lpgFlued", label: "Open-flued LPG appliances, total rating F", type: "number", optional: true, unit: "kW", use: [["vent", "#fluedRating", null, null, "0"]] }
  ];

  /* ---------- other languages ----------
     English is the source, in TOOLS and FIELDS above. Each further language lists only the texts:
       tools:  id  -> { title, tool }
       fields: key -> { label, hint, unit, options: { value: text } }
     Stored values never change with the language (a boat type is saved as "motor", not as its label).
     French terms follow the French editions of the EN ISO standards and Directive 2013/53/UE. */
  var L10N = { fr: {
    ui: {
      prefilled: "Prérempli à partir des données du bateau (étape 1 du RCD Navigator). Vous pouvez le modifier ici.",
      setInSheet: "Défini à l'étape 1 du RCD Navigator. Modifiez-le là-bas.",
      chip: "Données du bateau : {boat}{n} · Modifier dans le RCD Navigator",
      chipFields: " · {n} champs préremplis",
      chipEmpty: "Remplissez une fois l'étape 1 du RCD Navigator pour préremplir cet outil",
      yourProject: "votre projet"
    },
    tools: {
      win:       { title: "Identification des bateaux", tool: "Générateur de WIN" },
      plate:     { title: "Plaque du constructeur du bateau", tool: "Liste de contrôle de la plaque du constructeur (ISO 14945)" },
      reboard:   { title: "Prévention des chutes par-dessus bord et moyens permettant de remonter à bord", tool: "Liste de contrôle ISO 15085 chutes par-dessus bord et remontée à bord" },
      vis:       { title: "Visibilité à partir du poste de barre principal", tool: "Liste de contrôle du champ de vision ISO 11591" },
      maxload:   { title: "Stabilité, franc-bord et charge maximale", tool: "Feuille de calcul de la charge maximale (ISO 12217)" },
      window:    { title: "Ouvertures dans la coque, le pont et la superstructure", tool: "Liste de contrôle des fenêtres, hublots et panneaux" },
      bilge:     { title: "Pompage de cale", tool: "Liste de contrôle du pompage de cale (ISO 15083)" },
      footbasin: { title: "Envahissement", tool: "Liste de contrôle des cockpits et cavités autovideurs" },
      cleat:     { title: "Ancrage, amarrage et remorquage", tool: "Liste de contrôle des points d'ancrage ISO 15084" },
      avoid:     { title: "Caractéristiques concernant les manœuvres", tool: "Liste de contrôle ISO 11592-2 manœuvres et puissance maximale" },
      fuel:      { title: "Circuit d'alimentation et réservoirs à carburant", tool: "Liste de contrôle des réservoirs à carburant ISO 21487" },
      cable:     { title: "Système électrique", tool: "Liste de contrôle des installations électriques" },
      vdrop:     { title: "Système électrique", tool: "Calculateur de chute de tension" },
      vent:      { title: "Appareils à gaz", tool: "Calculateur de ventilation GPL ISO 10239" }
    },
    fields: {
      projectNumber: { label: "Numéro de projet", hint: "Sert à classer vos données et figure sur chaque rapport" },
      manufacturer: { label: "Fabricant", hint: "Nom commercial déposé ou marque déposée" },
      model: { label: "Nom du modèle", hint: "Désignation du modèle, par exemple Voyager 650" },
      designCategory: { label: "Catégorie de conception", hint: "Catégorie de conception la plus élevée revendiquée",
        options: { A: "A — En haute mer", B: "B — Au large", C: "C — À proximité de la côte", D: "D — En eaux abritées" } },
      boatType: { label: "Type de bateau",
        options: { motor: "Bateau à moteur, monocoque", motor_multi: "Bateau à moteur, multicoque (catamaran à moteur)", sail_mono: "Voilier monocoque", sail_multi: "Voilier multicoque", inflatable: "Bateau pneumatique ou semi-rigide" } },
      engineFuel: { label: "Moteur de propulsion", hint: "Carburant du ou des moteurs de propulsion. Détermine les normes et les exigences applicables",
        options: { none: "Sans moteur (voile ou pagaie uniquement)", diesel: "Diesel", petrol: "Essence", electric: "Électrique", hybrid: "Hybride (diesel et électrique)", lpg: "Moteur au GPL (gaz)" } },
      generator: { label: "Groupe électrogène à bord", hint: "Y compris un petit groupe de secours, par exemple sur un bateau électrique",
        options: { none: "Pas de groupe électrogène", diesel: "Groupe électrogène diesel", petrol: "Groupe électrogène essence", lpg: "Groupe électrogène au GPL" } },
      modelYear: { label: "Année modèle", hint: "L'année modèle est l'année où il est prévu de mettre le bateau sur le marché. Le fabricant l'attribue au modèle (ISO 10087). C'est la dernière partie du numéro d'identification du bateau (WIN) et elle peut différer de l'année de fabrication : un bateau construit en octobre 2026 peut être de l'année modèle 2027. Quatre chiffres, par exemple 2027" },
      winCraftType: { label: "Type de bateau pour le WIN",
        options: { "Monohull with Transom": "Monocoque avec tableau arrière", "Monohull without Transom": "Monocoque sans tableau arrière", "Catamaran": "Catamaran", "Trimaran": "Trimaran", "Inflatable Boat": "Bateau pneumatique" } },
      countryCode: { label: "Code du pays du fabricant", unit: "2 lettres", hint: "Code de pays ISO, par exemple ZA" },
      manufacturerCode: { label: "Code d'identification du fabricant (MIC)", unit: "3 caractères" },
      serialNumber: { label: "Numéro de série de la coque", unit: "5 caractères" },
      buildMonth: { label: "Mois de fabrication",
        options: { "1": "Janvier", "2": "Février", "3": "Mars", "4": "Avril", "5": "Mai", "6": "Juin", "7": "Juillet", "8": "Août", "9": "Septembre", "10": "Octobre", "11": "Novembre", "12": "Décembre" } },
      buildYear: { label: "Année de fabrication" },
      mfrStreet: { label: "Adresse du fabricant : rue", hint: "Rue et numéro uniquement. La ville, le code postal et le pays ont leurs propres champs" },
      mfrTown: { label: "Ville du fabricant" },
      mfrPostCode: { label: "Code postal du fabricant" },
      mfrCountry: { label: "Pays du fabricant", hint: "Nom complet du pays, par exemple Afrique du Sud" },
      notifiedBody: { label: "Numéro d'identification de l'organisme notifié", hint: "Uniquement si un organisme notifié intervient : son numéro à quatre chiffres, par exemple 0609" },
      mfrOutsideEU: { label: "Fabricant établi hors de l'UE", hint: "Un fabricant établi hors de l'UE désigne un mandataire établi dans l'UE (directive 2013/53/UE, article 8)",
        options: { no: "Non, le fabricant est établi dans l'UE", yes: "Oui, hors de l'UE : un mandataire est désigné" } },
      repName: { label: "Nom du mandataire" },
      repStreet: { label: "Adresse du mandataire : rue", hint: "Rue et numéro uniquement" },
      repTown: { label: "Ville du mandataire" },
      repPostCode: { label: "Code postal du mandataire" },
      repCountry: { label: "Pays du mandataire", hint: "Un État membre de l'UE" },
      nbName: { label: "Nom de l'organisme notifié" },
      nbStreet: { label: "Adresse de l'organisme notifié : rue", hint: "Rue et numéro uniquement" },
      nbTown: { label: "Ville de l'organisme notifié" },
      nbPostCode: { label: "Code postal de l'organisme notifié" },
      nbCountry: { label: "Pays de l'organisme notifié" },
      deckType: { label: "Pont", hint: "Entièrement fermé : pont et superstructure étanches sur tout le bateau. Partiellement protégé : ponté en partie, par exemple un pont avant avec un cockpit ouvert. Ouvert : pas de pont, ou seulement de petits pontages aux extrémités",
        options: { full: "Entièrement fermé", part: "Partiellement protégé", open: "Ouvert" } },
      integralExhaust: { label: "Échappement intégré", hint: "Échappement intégré : les gaz d'échappement sortent par le moteur ou l'embase elle-même, en général sous l'eau par le moyeu de l'hélice : tous les moteurs hors-bord et les embases arrière avec échappement par l'hélice. Un moteur in-bord ou à embase arrière avec une sortie d'échappement séparée dans la coque ou le tableau arrière n'a pas d'échappement intégré. Détermine si le constructeur du bateau doit évaluer le bruit (directive 2013/53/UE, annexe I.C)",
        options: { yes: "Oui", no: "Non" } },
      hullMaterial: { label: "Matériau de construction de la coque",
        options: { frp: "Plastique renforcé de fibres, moulé", al: "Aluminium, alliages d'aluminium", steel: "Acier, alliages d'acier", wood: "Bois", other: "Autre" } },
      hullMaterialOther: { label: "Autre matériau de coque (préciser)" },
      module: { label: "Module d'évaluation de la conception et de la construction" },
      maxPersons: { label: "Nombre maximal de personnes", unit: "personnes", hint: "Pour la catégorie de conception la plus élevée" },
      maxLoad: { label: "Charge maximale pour la plaque du constructeur (mMBP)", hint: "Exigence essentielle 3.6 et plaque du constructeur : personnes (75 kg chacune), effets personnels, provisions, cargaison, réservoirs portatifs, annexe et équipements supplémentaires, SANS le contenu des réservoirs fixes de carburant et d'eau. Pour un calcul correct, utilisez la feuille de calcul de la charge maximale (exigence essentielle 3.6)" },
      propulsion: { label: "Installation du moteur",
        options: { none: "Sans moteur", outboard: "Moteur hors-bord", sterndrive: "Embase arrière, échappement séparé", sterndrive_ie: "Embase arrière avec échappement intégré (par l'embase)", inboard_prop: "Moteur in-bord avec hélice", inboard_shaft: "Moteur in-bord avec ligne d'arbre", saildrive: "Sail-drive", waterjet: "Hydrojet", pod: "Pod", other: "Autre" } },
      engineCount: { label: "Nombre de moteurs de propulsion", hint: "1 pour un seul moteur, 2 pour deux moteurs" },
      maxPower: { label: "Puissance maximale assignée du moteur", hint: "Laisser vide s'il n'y a pas de moteur" },
      lh: { label: "Longueur de coque, LH", hint: "ISO 8666" },
      maxSpeed: { label: "Vitesse maximale", unit: "nœuds" },
      lwl: { label: "Longueur de flottaison, LWL", hint: "ISO 8666, bateau droit, dans son assiette de conception. Pour un multicoque, la coque individuelle la plus longue. Ce n'est pas la LWL en condition d'arrivée en charge utilisée par la feuille de calcul de la charge maximale" },
      beam: { label: "Bau de coque, BH", hint: "ISO 8666, pour la déclaration de conformité" },
      bcb: { label: "Bau entre centres de coques, BCB", hint: "Catamarans et trimarans uniquement : distance transversale entre les centres de carène des coques extérieures (ISO 12217-2, 3.4.5). Détermine si le bateau est évalué comme un monocoque (LH > 5 BCB)" },
      draught: { label: "Tirant d'eau maximal, Tmax", hint: "ISO 8666, pour la déclaration de conformité" },
      mldc: { label: "Déplacement en charge, mLDC", hint: "ISO 8666 et ISO 12217, condition de charge maximale : bateau lège plus la charge maximale, AVEC les réservoirs fixes de carburant et d'eau remplis à 95 % (et non la condition d'arrivée en charge, réservoirs à 10 %). Pour un calcul correct, utilisez la feuille de calcul de la charge maximale (exigence essentielle 3.6)" },
      tankManufacturer: { label: "Fabricant du réservoir à carburant", hint: "Uniquement pour un réservoir acheté tout fait : l'entreprise qui l'a fabriqué. Laisser vide pour un réservoir que vous construisez vous-même" },
      tankModel: { label: "Modèle ou type du réservoir à carburant", hint: "Uniquement pour un réservoir acheté tout fait : la référence du modèle ou du type figurant sur la déclaration de conformité du fabricant du réservoir (ISO 21487). Laisser vide pour un réservoir que vous construisez vous-même" },
      tankMaterial: { label: "Matériau du réservoir à carburant",
        options: { "Aluminium alloy": "Métal : alliage d'aluminium", "Stainless steel": "Métal : acier inoxydable", "Copper": "Métal : cuivre, étamé intérieurement", "Mild steel": "Métal : acier doux, galvanisé à chaud", "Aluminized steel": "Métal : acier aluminisé",
                   hdpe: "Plastique : polyéthylène haute densité (PEHD), par exemple rotomoulé", ldpe: "Plastique : polyéthylène basse densité (PEBD)", frp: "Plastique : plastique renforcé de fibres (PRF / PRV), non intégré", "other-nm": "Autre matériau non métallique" } },
      tankCapacity: { label: "Capacité du réservoir à carburant" },
      dcVoltage: { label: "Tension du système à courant continu",
        options: { "12": "12 V c.c.", "24": "24 V c.c.", "48": "48 V c.c." } },
      acPhase: { label: "Système à courant alternatif", hint: "Les installations triphasées peuvent aussi utiliser l'EN 60092-507",
        options: { none: "Pas de système à courant alternatif", single: "Courant alternatif monophasé", three: "Courant alternatif triphasé" } },
      acVoltage: { label: "Tension du système à courant alternatif", hint: "Laisser vide s'il n'y a pas de système à courant alternatif" },
      lpgUnflued: { label: "Appareils au GPL sans conduit de fumée, puissance totale U" },
      lpgFlued: { label: "Appareils au GPL à flamme nue avec conduit de fumée, puissance totale F" }
    }
  } };
  /* German terms follow the German editions of the EN ISO standards and Directive 2013/53/EU */
  L10N.de = {
 "ui": {
  "prefilled": "Aus Ihren Bootsdaten übernommen (RCD Navigator, Schritt 1). Sie können es hier ändern.",
  "setInSheet": "In Schritt 1 des RCD Navigator festgelegt. Dort ändern.",
  "chip": "Bootsdaten: {boat}{n} · Im RCD Navigator ändern",
  "chipFields": " · {n} Felder ausgefüllt",
  "chipEmpty": "Füllen Sie Schritt 1 des RCD Navigator einmal aus, dann ist dieses Werkzeug vorausgefüllt",
  "yourProject": "Ihr Projekt"
 },
 "tools": {
  "win": {
   "title": "Kennzeichnung der Wasserfahrzeuge",
   "tool": "WIN-Generator"
  },
  "plate": {
   "title": "Plakette des Herstellers des Wasserfahrzeugs",
   "tool": "Checkliste Hersteller-Schild (ISO 14945)"
  },
  "reboard": {
   "title": "Schutz vor dem Überbordfallen und Wiedereinstiegsmittel",
   "tool": "Checkliste ISO 15085 Überbordfallen und Wiedereinstieg"
  },
  "vis": {
   "title": "Sicht vom Hauptsteuerstand",
   "tool": "Checkliste Sichtfeld ISO 11591"
  },
  "maxload": {
   "title": "Stabilität, Freibord und maximale Zuladung",
   "tool": "Arbeitsblatt Maximale Zuladung (ISO 12217)"
  },
  "window": {
   "title": "Öffnungen im Bootskörper, im Deck und in den Aufbauten",
   "tool": "Checkliste Fenster, Bullaugen und Luken"
  },
  "bilge": {
   "title": "Lenzen der Bilge",
   "tool": "Checkliste Lenzeinrichtungen (ISO 15083)"
  },
  "footbasin": {
   "title": "Überflutung",
   "tool": "Checkliste Plichten und Rezesse"
  },
  "cleat": {
   "title": "Ankern, Vertäuen und Schleppen",
   "tool": "Checkliste Festpunkte ISO 15084"
  },
  "avoid": {
   "title": "Bedienungseigenschaften",
   "tool": "Checkliste ISO 11592-2 Manövrieren und maximale Motorleistung"
  },
  "fuel": {
   "title": "Kraftstoffsystem und Kraftstofftanks",
   "tool": "Checkliste Kraftstofftanks ISO 21487"
  },
  "cable": {
   "title": "Elektrisches System",
   "tool": "Checkliste Elektrische Anlagen"
  },
  "vdrop": {
   "title": "Elektrisches System",
   "tool": "Spannungsfallrechner"
  },
  "vent": {
   "title": "Gassystem",
   "tool": "LPG-Belüftungsrechner ISO 10239"
  }
 },
 "fields": {
  "projectNumber": {
   "label": "Projektnummer",
   "hint": "Zum Ablegen Ihrer Daten, steht auf jedem Bericht"
  },
  "manufacturer": {
   "label": "Hersteller",
   "hint": "Eingetragener Name oder eingetragene Marke"
  },
  "model": {
   "label": "Modellname",
   "hint": "Modellbezeichnung, zum Beispiel Voyager 650"
  },
  "designCategory": {
   "label": "Entwurfskategorie",
   "hint": "Höchste beanspruchte Entwurfskategorie",
   "options": {
    "A": "A — Hochsee",
    "B": "B — Außerhalb von Küstengewässern",
    "C": "C — Küstennahe Gewässer",
    "D": "D — Geschützte Gewässer"
   }
  },
  "boatType": {
   "label": "Bootstyp",
   "options": {
    "motor": "Motorboot, Einrumpf",
    "motor_multi": "Motorboot, Mehrrumpf (Motorkatamaran)",
    "sail_mono": "Segelboot, Einrumpf",
    "sail_multi": "Segelboot, Mehrrumpf",
    "inflatable": "Aufblasbares Boot oder RIB"
   }
  },
  "engineFuel": {
   "label": "Antriebsmotor",
   "hint": "Kraftstoff des Antriebsmotors oder der Antriebsmotoren. Entscheidet, welche Normen und Anforderungen gelten",
   "options": {
    "none": "Kein Motor (nur Segel oder Paddel)",
    "diesel": "Diesel",
    "petrol": "Ottokraftstoff (Benzin)",
    "electric": "Elektrisch",
    "hybrid": "Hybrid (Diesel und elektrisch)",
    "lpg": "LPG-Motor (Gas)"
   }
  },
  "generator": {
   "label": "Generator an Bord",
   "hint": "Auch ein kleiner Notgenerator, zum Beispiel auf einem Elektroboot",
   "options": {
    "none": "Kein Generator",
    "diesel": "Dieselgenerator",
    "petrol": "Generator mit Ottomotor",
    "lpg": "LPG-Generator"
   }
  },
  "modelYear": {
   "label": "Modelljahr",
   "hint": "Das Modelljahr ist das Jahr, in dem das Boot auf den Markt kommen soll. Der Hersteller vergibt es für das Modell (ISO 10087). Es ist der letzte Teil der WIN und kann vom Baujahr abweichen: Ein im Oktober 2026 gebautes Boot kann Modelljahr 2027 haben. Vier Ziffern, zum Beispiel 2027"
  },
  "winCraftType": {
   "label": "Bootsart für die WIN",
   "options": {
    "Monohull with Transom": "Einrumpf mit Spiegel",
    "Monohull without Transom": "Einrumpf ohne Spiegel",
    "Catamaran": "Katamaran",
    "Trimaran": "Trimaran",
    "Inflatable Boat": "Aufblasbares Boot"
   }
  },
  "countryCode": {
   "label": "Ländercode des Herstellers",
   "hint": "ISO-Ländercode, zum Beispiel ZA",
   "unit": "2 Buchstaben"
  },
  "manufacturerCode": {
   "label": "Herstellercode (MIC)",
   "unit": "3 Zeichen"
  },
  "serialNumber": {
   "label": "Seriennummer des Rumpfes",
   "unit": "5 Zeichen"
  },
  "buildMonth": {
   "label": "Monat der Herstellung",
   "options": {
    "1": "Januar",
    "2": "Februar",
    "3": "März",
    "4": "April",
    "5": "Mai",
    "6": "Juni",
    "7": "Juli",
    "8": "August",
    "9": "September",
    "10": "Oktober",
    "11": "November",
    "12": "Dezember"
   }
  },
  "buildYear": {
   "label": "Jahr der Herstellung"
  },
  "mfrStreet": {
   "label": "Straße des Herstellers",
   "hint": "Nur Straße und Hausnummer. Ort, Postleitzahl und Land haben eigene Felder"
  },
  "mfrTown": {
   "label": "Ort des Herstellers"
  },
  "mfrPostCode": {
   "label": "Postleitzahl des Herstellers"
  },
  "mfrCountry": {
   "label": "Land des Herstellers",
   "hint": "Vollständiger Name des Landes, zum Beispiel Südafrika"
  },
  "notifiedBody": {
   "label": "Kennnummer der notifizierten Stelle",
   "hint": "Nur wenn eine notifizierte Stelle beteiligt ist: ihre vierstellige Nummer, zum Beispiel 0609"
  },
  "mfrOutsideEU": {
   "label": "Hersteller außerhalb der EU",
   "hint": "Ein Hersteller außerhalb der EU benennt einen in der EU ansässigen Bevollmächtigten (Sportbootrichtlinie, Artikel 8)",
   "options": {
    "no": "Nein, der Hersteller ist in der EU",
    "yes": "Ja, außerhalb der EU: Ein Bevollmächtigter ist benannt"
   }
  },
  "repName": {
   "label": "Name des Bevollmächtigten"
  },
  "repStreet": {
   "label": "Straße des Bevollmächtigten",
   "hint": "Nur Straße und Hausnummer"
  },
  "repTown": {
   "label": "Ort des Bevollmächtigten"
  },
  "repPostCode": {
   "label": "Postleitzahl des Bevollmächtigten"
  },
  "repCountry": {
   "label": "Land des Bevollmächtigten",
   "hint": "Ein Mitgliedstaat der EU"
  },
  "nbName": {
   "label": "Name der notifizierten Stelle"
  },
  "nbStreet": {
   "label": "Straße der notifizierten Stelle",
   "hint": "Nur Straße und Hausnummer"
  },
  "nbTown": {
   "label": "Ort der notifizierten Stelle"
  },
  "nbPostCode": {
   "label": "Postleitzahl der notifizierten Stelle"
  },
  "nbCountry": {
   "label": "Land der notifizierten Stelle"
  },
  "deckType": {
   "label": "Deck",
   "hint": "Geschlossen: wetterdichtes Deck und Aufbauten über dem ganzen Boot. Teilweise geschlossen: teilweise gedeckt, zum Beispiel Vordeck mit offener Plicht. Offen: kein Deck oder nur kleine Decks an den Enden",
   "options": {
    "full": "Geschlossen (voll gedeckt)",
    "part": "Teilweise geschlossen (teil gedeckt)",
    "open": "Offen"
   }
  },
  "integralExhaust": {
   "label": "Integriertes Abgassystem",
   "hint": "Integriertes Abgassystem: Die Abgase treten durch den Motor oder den Antrieb selbst aus, meist unter Wasser durch die Propellernabe: alle Außenborder und Z-Antriebe mit Auspuff durch den Propeller. Ein Innenborder oder Z-Antrieb mit eigenem Abgasauslass in Rumpf oder Spiegel hat kein integriertes Abgassystem. Entscheidet, ob der Bootsbauer das Geräusch bewerten muss (Sportbootrichtlinie, Anhang I.C)",
   "options": {
    "yes": "Ja",
    "no": "Nein"
   }
  },
  "hullMaterial": {
   "label": "Baumaterial des Rumpfes",
   "options": {
    "frp": "Faserverstärkter Kunststoff (GFK)",
    "al": "Aluminium, Aluminiumlegierungen",
    "steel": "Stahl, Stahllegierungen",
    "wood": "Holz",
    "other": "Anderes"
   }
  },
  "hullMaterialOther": {
   "label": "Anderes Rumpfmaterial (beschreiben)"
  },
  "module": {
   "label": "Modul für Entwurf und Bau"
  },
  "maxPersons": {
   "label": "Höchstzahl der Personen",
   "hint": "Für die höchste Entwurfskategorie",
   "unit": "Personen"
  },
  "maxLoad": {
   "label": "Maximale Zuladung für das Hersteller-Schild (mMBP)",
   "hint": "Anforderung 3.6 und Hersteller-Schild: Personen (je 75 kg), persönliche Gegenstände, Vorräte, Ladung, tragbare Tanks, Beiboot und Zusatzausrüstung, OHNE den Inhalt fester Kraftstoff- und Wassertanks. Für die richtige Berechnung das Arbeitsblatt Maximale Zuladung nutzen (Anforderung 3.6)"
  },
  "propulsion": {
   "label": "Motoreinbau",
   "options": {
    "none": "Kein Motor",
    "outboard": "Außenborder",
    "sterndrive": "Z-Antrieb, getrennter Auspuff",
    "sterndrive_ie": "Z-Antrieb mit integriertem Abgassystem (durch den Antrieb)",
    "inboard_prop": "Innenborder mit Propeller",
    "inboard_shaft": "Innenborder mit Wellenanlage",
    "saildrive": "Saildrive",
    "waterjet": "Strahlantrieb",
    "pod": "Pod-Antrieb",
    "other": "Anderer"
   }
  },
  "engineCount": {
   "label": "Anzahl der Antriebsmotoren",
   "hint": "1 bei einem Motor, 2 bei zwei Motoren"
  },
  "maxPower": {
   "label": "Maximale Nennleistung des Motors",
   "hint": "Ohne Motor leer lassen"
  },
  "lh": {
   "label": "Rumpflänge, LH",
   "hint": "ISO 8666"
  },
  "maxSpeed": {
   "label": "Höchstgeschwindigkeit",
   "unit": "Knoten"
  },
  "lwl": {
   "label": "Wasserlinienlänge, LWL",
   "hint": "ISO 8666, Boot aufrecht im Entwurfstrimm. Bei Mehrrumpfbooten der längste einzelne Rumpf. Nicht die LWL im beladenen Zustand bei Ankunft aus dem Arbeitsblatt Maximale Zuladung"
  },
  "beam": {
   "label": "Rumpfbreite, BH",
   "hint": "ISO 8666, für die Konformitätserklärung"
  },
  "bcb": {
   "label": "Breite zwischen den Rumpfmitten, BCB",
   "hint": "Nur Katamarane und Trimarane: Querabstand zwischen den Auftriebsschwerpunkten der äußeren Rümpfe (ISO 12217-2, 3.4.5). Entscheidet, ob das Boot als Einrumpfboot bewertet wird (LH > 5 BCB)"
  },
  "draught": {
   "label": "Maximaler Tiefgang, Tmax",
   "hint": "ISO 8666, für die Konformitätserklärung"
  },
  "mldc": {
   "label": "Verdrängung beladen, mLDC",
   "hint": "ISO 8666 und ISO 12217, maximaler Beladungszustand: Leichtbeladungszustand plus maximale Zuladung, MIT festen Kraftstoff- und Wassertanks bei 95 % (nicht der beladene Zustand bei Ankunft mit Tanks bei 10 %). Für die richtige Berechnung das Arbeitsblatt Maximale Zuladung nutzen (Anforderung 3.6)"
  },
  "tankManufacturer": {
   "label": "Hersteller des Kraftstofftanks",
   "hint": "Nur bei fertig gekauftem Tank: das Unternehmen, das ihn gebaut hat. Bei selbst gebautem Tank leer lassen"
  },
  "tankModel": {
   "label": "Modell oder Typ des Kraftstofftanks",
   "hint": "Nur bei fertig gekauftem Tank: Modell- oder Typbezeichnung auf der Konformitätserklärung des Tankherstellers (ISO 21487). Bei selbst gebautem Tank leer lassen"
  },
  "tankMaterial": {
   "label": "Werkstoff des Kraftstofftanks",
   "options": {
    "Aluminium alloy": "Metall: Aluminiumlegierung",
    "Stainless steel": "Metall: nichtrostender Stahl",
    "Copper": "Metall: Kupfer, innen verzinnt",
    "Mild steel": "Metall: Baustahl, feuerverzinkt",
    "Aluminized steel": "Metall: aluminierter Stahl",
    "hdpe": "Kunststoff: Polyethylen hoher Dichte (HDPE), zum Beispiel rotationsgeformt",
    "ldpe": "Kunststoff: Polyethylen niedriger Dichte (LDPE)",
    "frp": "Kunststoff: faserverstärkter Kunststoff (GFK), nicht integriert",
    "other-nm": "Anderer nicht metallener Werkstoff"
   }
  },
  "tankCapacity": {
   "label": "Fassungsvermögen des Kraftstofftanks"
  },
  "dcVoltage": {
   "label": "Spannung des DC-Systems",
   "options": {
    "12": "12 V DC",
    "24": "24 V DC",
    "48": "48 V DC"
   }
  },
  "acPhase": {
   "label": "AC-System",
   "hint": "Drehstromanlagen können auch EN 60092-507 nutzen",
   "options": {
    "none": "Kein AC-System",
    "single": "Einphasiges AC",
    "three": "Drehstrom (dreiphasiges AC)"
   }
  },
  "acVoltage": {
   "label": "Spannung des AC-Systems",
   "hint": "Ohne AC-System leer lassen"
  },
  "lpgUnflued": {
   "label": "LPG-Geräte ohne Rauchabzug, Gesamtleistung U"
  },
  "lpgFlued": {
   "label": "LPG-Geräte mit offenem Brenner und Rauchabzug, Gesamtleistung F"
  }
 }
};

  function lang() {
    if (root.BPMI18n) return root.BPMI18n.lang;
    try { return localStorage.getItem("bpm.lang") === "fr" ? "fr" : "en"; }   /* pages without the language switch have no German */ catch (e) { return "en"; }
  }
  function tr(kind, id, prop, english) {
    var l = L10N[lang()], o = l && l[kind] && l[kind][id];
    return (o && o[prop] != null) ? o[prop] : english;
  }
  function toolText(t, prop) { return tr("tools", t.id, prop, t[prop]); }
  function fieldText(f, prop) { return tr("fields", f.key, prop, f[prop]); }
  function optionText(f, value, english) {
    var o = tr("fields", f.key, "options", null);
    return (o && o[value] != null) ? o[value] : english;
  }
  function ui(key, english, values) {
    var l = L10N[lang()], s = (l && l.ui && l.ui[key] != null) ? l.ui[key] : english;
    return values ? s.replace(/\{(\w+)\}/g, function (m, n) { return values[n] != null ? values[n] : m; }) : s;
  }

  /* ---------- storage ---------- */
  function readStore() {
    try { var s = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); if (s && s.boats) return s; } catch (e) {}
    return { current: "", boats: {} };
  }
  /* contact address for the builder's plate and owner's manual, put together from the address parts;
     an address entered before the parts existed is kept until the parts are filled in */
  function joinAddress(v) {
    var t = function (k) { return String(v[k] == null ? "" : v[k]).trim(); };
    if (!t("mfrStreet") && !t("mfrTown") && !t("mfrPostCode") && !t("mfrCountry")) return;
    var town = [t("mfrPostCode"), t("mfrTown")].filter(Boolean).join(" ");
    v.contactAddress = [t("mfrStreet"), town, t("mfrCountry")].filter(Boolean).join(", ");
  }
  function writeStore(s) {
    try { Object.keys(s.boats || {}).forEach(function (k) { var b = s.boats[k]; if (b && b.values) joinAddress(b.values); }); } catch (e) {}
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); return true; } catch (e) { return false; }
  }
  function currentBoat(s) { s = s || readStore(); return s.boats[s.current] || null; }

  function toolById(id) { for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) return TOOLS[i]; return null; }
  function fieldsForTool(id) {
    return FIELDS.filter(function (f) { return f.use.some(function (u) { return u[0] === id; }); });
  }
  function toolsForField(f) {
    var ids = []; f.use.forEach(function (u) { if (ids.indexOf(u[0]) < 0) ids.push(u[0]); });
    return TOOLS.filter(function (t) { return ids.indexOf(t.id) >= 0; });
  }

  /* ---------- filling a tool page ---------- */
  function norm(x) { return String(x == null ? "" : x).toLowerCase().replace(/&mdash;|—|–/g, "-").replace(/\s+/g, " ").trim(); }

  function pickOption(sel, v, mode) {
    var opts = Array.prototype.slice.call(sel.options), want = norm(v), i, o, t;
    for (i = 0; i < opts.length; i++) { o = opts[i]; if (norm(o.value) === want || norm(o.textContent) === want) return o; }
    for (i = 0; i < opts.length; i++) {
      o = opts[i]; t = norm(o.textContent);
      if (mode === "cat" && (new RegExp("^(category )?" + want + "\\b")).test(t)) return o;
      if (mode === "country" && t.indexOf("(" + want + ")") >= 0) return o;
      if (mode === "month" && (norm(o.value) === String(parseInt(want, 10)) || norm(o.value) === ("0" + want).slice(-2))) return o;
      if ((mode === "start" || !mode) && want && t.indexOf(want) === 0) return o;
    }
    if (mode === "month") {
      var idx = parseInt(want, 10);
      var named = opts.filter(function (x) { return x.value !== "" && !/select/i.test(x.textContent); });
      if (named.length === 12 && named[idx - 1]) return named[idx - 1];
    }
    return null;
  }

  function isEmpty(el) {
    if (el.tagName === "SELECT") {
      /* a select counts as empty while it still shows the page's own starting option */
      var def = 0;
      for (var k = 0; k < el.options.length; k++) if (el.options[k].defaultSelected) { def = k; break; }
      return el.selectedIndex <= def;
    }
    return String(el.value).trim() === "";
  }

  function fire(el) {
    ["input", "change"].forEach(function (n) { try { el.dispatchEvent(new Event(n, { bubbles: true })); } catch (e) {} });
  }

  function markFilled(el) {
    if (el.getAttribute("data-bpm-filled")) return;
    el.setAttribute("data-bpm-filled", "1");
    el.style.boxShadow = "inset 3px 0 0 #c8860a";
    el.title = ui("prefilled", "Pre-filled from your boat data (RCD Navigator step 1). You can change it here.");
  }

  function pageMatches(page) {
    var p = decodeURIComponent(location.pathname).replace(/^\/+/, "");
    return p === page || p.slice(-(page.length + 1)) === "/" + page;
  }

  function fillPage() {
    var tool = null, i, j;
    for (i = 0; i < TOOLS.length && !tool; i++)
      for (j = 0; j < TOOLS[i].pages.length; j++) if (pageMatches(TOOLS[i].pages[j])) { tool = TOOLS[i]; break; }
    if (!tool) return { tool: null, filled: [] };

    var store = readStore(), boat = currentBoat(store);
    var data = (boat && boat.values) || {};
    var filled = [];

    FIELDS.forEach(function (f) {
      f.use.forEach(function (u) {
        if (u[0] !== tool.id || !u[1]) return;
        var selector = typeof u[1] === "function" ? u[1](data) : u[1];
        var el = selector ? document.querySelector(selector) : null;
        if (!el) return;
        var raw = data[f.key];

        /* radio buttons: tick the one whose value matches, if none is ticked yet */
        if (el.type === "radio") {
          var group = Array.prototype.slice.call(document.querySelectorAll('input[type=radio][name="' + el.name + '"]'));
          if (raw === undefined || raw === "" || group.some(function (r) { return r.checked; })) return;
          var rv = norm(u[2] ? conv[u[2]](raw) : raw);
          var hit = group.filter(function (r) { return norm(r.value) === rv; })[0];
          if (hit) { hit.checked = true; fire(hit); markFilled(hit.closest("label") || hit); filled.push(f.key); }
          return;
        }
        /* tick boxes: tick it when the Boat Data Sheet says yes (the page never unticks it) */
        if (el.type === "checkbox") {
          if (raw === undefined || raw === "" || el.checked || el.getAttribute("data-bpm-filled")) return;
          if (u[2] ? conv[u[2]](raw) : raw) { el.setAttribute("data-bpm-filled", "1"); el.checked = true; fire(el); markFilled(el.closest("label") || el); filled.push(f.key); }
          else el.setAttribute("data-bpm-filled", "0");
          return;
        }
        var plain = !u[2] && u[3] !== "cat" && u[3] !== "country" && u[3] !== "month" && el.tagName !== "SELECT" && typeof u[1] !== "function";

        var pageDefault = u[4] !== undefined && String(el.value) === String(u[4]) && String(raw) !== String(u[4]);
        /* master tools (Maximum Load Worksheet): the Boat Data Sheet always wins, so every page shows the same boat */
        var master = !!tool.master && raw !== undefined && raw !== "";
        if (master && el.tagName === "SELECT") { el.disabled = true; el.style.background = "#eceae4"; el.style.color = "#1a1a1a"; el.title = ui("setInSheet", "Set in RCD Navigator step 1. Change it there."); }
        if (raw !== undefined && raw !== "" && (isEmpty(el) || pageDefault || master)) {
          var v = u[2] ? conv[u[2]](raw) : raw;
          if (el.tagName === "SELECT") {
            var o = pickOption(el, v, u[3]);
            if (o) { el.value = o.value; o.selected = true; fire(el); markFilled(el); filled.push(f.key); }
          } else { el.value = v; fire(el); markFilled(el); filled.push(f.key); }
        }

        /* write plain edits back to the sheet so the two never disagree */
        if (plain && !el.getAttribute("data-bpm-listen")) {
          el.setAttribute("data-bpm-listen", "1");
          el.addEventListener("change", function () {
            var s = readStore(); if (!s.current || !s.boats[s.current]) return;
            s.boats[s.current].values[f.key] = el.value;
            s.boats[s.current].updated = new Date().toISOString();
            writeStore(s);
          });
        }
      });
    });
    return { tool: tool, filled: filled, boat: data.projectNumber || (boat ? ui("yourProject", "your project") : "") };
  }

  function chip(res) {
    if (!res.tool || document.getElementById("bpm-boatdata-chip")) return;
    var c = document.createElement("a");
    c.id = "bpm-boatdata-chip";
    c.href = SHEET;
    c.target = "_blank";
    c.rel = "noopener";
    c.textContent = res.boat
      ? ui("chip", "Boat data: {boat}{n} · Edit in the RCD Navigator", { boat: res.boat, n: res.filled ? ui("chipFields", " · {n} fields pre-filled", { n: res.filled }) : "" })
      : ui("chipEmpty", "Fill in step 1 of the RCD Navigator once to pre-fill this tool");
    c.setAttribute("style", "position:fixed;right:14px;bottom:14px;z-index:99999;background:#1a2e4a;color:#fff;text-decoration:none;" +
      "font:600 13px/1.3 Barlow,Arial,sans-serif;padding:8px 12px;border-radius:6px;border-left:4px solid #c8860a;box-shadow:0 2px 8px rgba(0,0,0,.25);max-width:calc(100vw - 28px)");
    var printCss = document.createElement("style");
    printCss.textContent = "@media print{#bpm-boatdata-chip{display:none!important}}";
    document.head.appendChild(printCss);
    document.body.appendChild(c);
  }

  function boot() {
    if (root.BPM_BOATDATA_SHEET) return;            /* the sheet itself does not self-fill */
    var tries = 0, best = { tool: null, keys: {} };
    /* some tools draw their fields after load, so retry briefly */
    (function run() {
      var r = fillPage();
      if (r.tool) { best.tool = r.tool; best.boat = r.boat; r.filled.forEach(function (k) { best.keys[k] = 1; }); }
      if (++tries < 6) setTimeout(run, tries < 3 ? 300 : 900);
      else { best.filled = Object.keys(best.keys).length; chip(best); }
    })();
  }

  root.BPMBoatData = {
    SITE: SITE, STORE_KEY: STORE_KEY, TOOLS: TOOLS, FIELDS: FIELDS,
    readStore: readStore, writeStore: writeStore, currentBoat: currentBoat,
    toolById: toolById, fieldsForTool: fieldsForTool, toolsForField: toolsForField,
    fillPage: fillPage,
    L10N: L10N, toolText: toolText, fieldText: fieldText, optionText: optionText
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})(window);
