The Farming Foundation
======================

Static, fully client-side livestock & poultry feed formulation + disease trekker tools.
Deploy-ready on Netlify: drag/drop or `netlify deploy`.

Folder Layout
-------------
index.html        : Home with image slider.
about.html        : Founder + mission.
feed.html         : Interactive feed formulation calculator (poultry + ruminants).
disease.html      : Symptom-based disease trekker (cattle, buffalo, sheep, goat, poultry).
contact.html      : WhatsApp contact.

assets/css/style.css         : Theme (green + blue).
assets/js/*.js               : Modules (ES6). main.js (nav + WA), slider.js, feedcalc.js (calculator), lp-solver.js (simple optimizer), disease.js.
assets/data/*.json           : Ingredient nutrient table, target tables, disease knowledgebase.
assets/img/                  : Logo + banner images (user-supplied).

Usage
-----
1. Open `feed.html`.
2. Choose batch size (40 kg dairy/fattening; 50 kg poultry; 1000 kg bulk).
3. Choose animal mode (Poultry vs Ruminant).
4. For Poultry: choose Layer/Broiler and age/production phase. Targets update automatically.
5. Tick the ingredients you want to use. Enter Quantity (kg as-fed) and Price per kg.
6. Click **Smart Auto-Formulation** to balance CP & ME at minimum cost across selected ingredients.
7. Click **Smart Cost-Effective Formulation** to impose a maximum finished feed cost/kg and adjust mix.
8. Summary cards show batch totals, nutrient density, and cost.
9. Disease Trekker: choose species, mark symptoms, click Diagnose.

Data Sources (Representative)
-----------------------------
Ingredient nutrient averages compiled from Feedipedia, INRAE CIRAD AFZ Feed Tables, ADM, UF/IFAS, OSU Extension, Poultry Hub Australia, MSD Vet Manual, and others. Values normalized to % of dry matter (except DM%). See in-page comments and JSON `ref` fields for source IDs corresponding to citation list in your project notes.

Disclaimer
----------
Values are typical averages. Ingredient quality varies by origin, processing, season, and storage. Always test feeds (proximate + minerals) and consult with a qualified nutritionist before finalizing rations. Disease outputs are decision-support only, not a diagnosis; contact a veterinarian.

License
-------
Project code released under MIT License. Data values compiled from public domain / fair-use extension sources for educational use.
