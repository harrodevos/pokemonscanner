const steps = [
  { id: 0, phase: "Voorbereiding", title: "Plan opdelen en voortgangssite maken", summary: "Het bronplan vertalen naar controleerbare prompts en een lokaal voortgangsoverzicht opleveren.", prompt: "Lees Docs/PlanVanAanpak.txt volledig. Deel het project op in kleine, logisch afhankelijke bouwstappen met per stap een concrete opdracht en acceptatiecriteria. Maak een lokale voortgangssite die per stap de status, prompt en goedkeuringspoort toont. Voer nog geen scanner-implementatie uit.", status: "done" },
  { id: 1, phase: "Fase 1 · Fundament", title: "Architectuur en technische keuzes vastleggen", summary: "Leg grenzen, gegevensstromen, poorten en mappenstructuur vast voordat er productiecode komt.", prompt: "Werk uitsluitend de architectuur van de Pokemon Deal Scanner uit. Beschrijf de verantwoordelijkheden en communicatie tussen n8n, FastAPI, PostgreSQL en Next.js, de marketplace-adaptergrens, configuratie- en secretstrategie, health checks, loggingbasis en de exacte projectstructuur. Leg keuzes vast in Docs/Architecture.md. Schrijf nog geen applicatiecode. Controleer het document op overeenstemming met PlanVanAanpak.txt, rapporteer het resultaat en wacht daarna op expliciete goedkeuring.", status: "done" },
  { id: 2, phase: "Fase 1 · Fundament", title: "Repositorybasis en configuratie", summary: "Maak de definitieve mappen, ignore-regels, voorbeeldconfiguratie en eerste handleiding.", prompt: "Implementeer alleen de repositorybasis volgens de goedgekeurde architectuur: backend-, frontend- en n8n-mappen, .gitignore, veilige .env.example en een README met vereisten en lokale startinstructies. Voeg geen echte secrets toe. Valideer de structuur en documentatie, rapporteer alle wijzigingen en wacht op goedkeuring.", status: "approval" },
  { id: 3, phase: "Fase 1 · Fundament", title: "Minimale FastAPI-service", summary: "Bouw een containeriseerbare backend met health endpoint, configuratie en gestructureerde logging.", prompt: "Bouw uitsluitend de minimale FastAPI-backend voor Fase 1. Voeg configuratie via Pydantic, GET /health, loggingbasis, dependency-structuur, Dockerfile en gerichte tests toe. Nog geen businesslogica of domeinmodellen. Draai de backendtests en controleer de health-response. Rapporteer en wacht op goedkeuring." },
  { id: 4, phase: "Fase 1 · Fundament", title: "PostgreSQL en backend-connectiviteit", summary: "Configureer persistente databaseopslag en bewijs dat FastAPI PostgreSQL kan bereiken.", prompt: "Voeg uitsluitend PostgreSQL en de basis-databaseverbinding toe. Configureer veilige omgevingsvariabelen, SQLAlchemy engine/session, een database health check en persistent volume. Maak nog geen domeinmodellen of Alembic-migraties. Test connectiviteit en foutgedrag, rapporteer en wacht op goedkeuring." },
  { id: 5, phase: "Fase 1 · Fundament", title: "n8n-basisservice", summary: "Voeg n8n met persistente data, veilige configuratie en bereikbaarheid toe.", prompt: "Voeg uitsluitend de n8n-service voor het fundament toe. Configureer persistent volume, interne netwerktoegang tot http://backend:8000, veilige variabelen en een bereikbaarheidstest. Maak nog geen scanworkflow. Rapporteer de validatie en wacht op goedkeuring." },
  { id: 6, phase: "Fase 1 · Fundament", title: "Frontendbasis en statuspagina", summary: "Maak de containeriseerbare Next.js-basis met een echte statusweergave.", prompt: "Bouw uitsluitend de Next.js-frontendbasis. Maak een toegankelijke statuspagina die de backend-health toont, voeg configuratie en Dockerfile toe en voorkom placeholders die starten blokkeren. Voeg nog geen Deals- of Watchlists-functionaliteit toe. Test build en bereikbaarheid, rapporteer en wacht op goedkeuring." },
  { id: 7, phase: "Fase 1 · Fundament", title: "Docker Compose integratie en Fase 1-keuring", summary: "Laat alle vier services samen starten en voer de volledige fundamentcontrole uit.", prompt: "Integreer postgres, n8n, backend en frontend in een Docker Compose-project met intern netwerk, volumes, service health checks en correcte afhankelijkheden. Valideer compose, start de volledige stack en controleer containers, FastAPI health, frontend, n8n en PostgreSQL-connectiviteit. Los Fase 1-problemen op, documenteer bewijs en resterende risico's en wacht op goedkeuring voordat Fase 2 begint." },
  { id: 8, phase: "Fase 2 · Database", title: "Databaseschema ontwerpen", summary: "Definieer relaties, constraints, enums, geldvelden en UTC-tijdstempels voor de kerndata.", prompt: "Ontwerp uitsluitend het databaseschema voor Card, Listing, Seller, PriceObservation, Deal, Watchlist en ScanRun. Leg relaties, unieke constraints, indexen, status-enums, Decimal-geldvelden en UTC-timestamps vast in een schema-document. Houd marketplace-afhankelijkheden buiten het kerndomein. Schrijf nog geen migratie. Review het ontwerp en wacht op goedkeuring." },
  { id: 9, phase: "Fase 2 · Database", title: "SQLAlchemy-modellen en Alembic", summary: "Implementeer het goedgekeurde schema en de eerste reproduceerbare migratie.", prompt: "Implementeer de goedgekeurde SQLAlchemy-modellen en configureer Alembic. Genereer een eerste migratie, controleer de SQL en test upgrade en downgrade op een schone testdatabase. Voeg modeltests toe waar constraints belangrijk zijn. Rapporteer en wacht op goedkeuring." },
  { id: 10, phase: "Fase 2 · Database", title: "Repositories en duplicate detection", summary: "Maak opslaginterfaces en het gedrag voor nieuwe, gewijzigde en verdwenen listings.", prompt: "Implementeer repositoryinterfaces en opslaglogica voor de kernmodellen. Bouw duplicate detection op marketplace + external_listing_id, inclusief opnieuw analyseren bij relevante prijswijziging, overslaan zonder wijziging en statuswijziging bij verdwenen listings. Voeg tests toe, draai ze en wacht na rapportage op goedkeuring." },
  { id: 11, phase: "Fase 3 · Businesslogica", title: "Universeel listingmodel en ListingFilter", summary: "Normaliseer marketplace-data en onderschep bekende false positives vroeg.", prompt: "Definieer het universele interne listingmodel met alle velden uit het plan. Implementeer conditie-, taal-, grading- en prijsnormalisatie plus ListingFilter voor proxy/custom/digitaal/lots/sealed/accessoires/replica en andere bekende false positives. Lever rejection reasons en tests met fixtures. Rapporteer en wacht op goedkeuring." },
  { id: 12, phase: "Fase 3 · Businesslogica", title: "CardMatcher", summary: "Herken kaart, set, nummer, variant, taal en grading met verklaarbare confidence.", prompt: "Implementeer CardMatcher met deterministische extractie en fuzzy matching voor kaartnummer, naam, set, variant, taal, conditie en grading. Retourneer een confidence van 0-100 en verklarende matchsignalen. Behandel lage confidence veilig en vergelijk raw nooit met graded. Voeg representatieve pytest-fixtures en grensgevallen toe. Rapporteer en wacht op goedkeuring." },
  { id: 13, phase: "Fase 3 · Businesslogica", title: "PricingEngine", summary: "Bereken marktwaarde uit vergelijkbare observaties met mediaan, uitschieters en confidence.", prompt: "Implementeer PricingEngine met strikte prijsidentiteit voor raw/graded, Decimal-bedragen, relevante observaties, outlier-behandeling en mediaan. Retourneer estimated_market_value, count, min, max, median en price_confidence. Ontwerp uitbreidbaar voor verkochte listings en externe bronnen. Voeg tests toe, rapporteer en wacht op goedkeuring." },
  { id: 14, phase: "Fase 3 · Businesslogica", title: "SellerScorer", summary: "Combineer feedbackpercentage en volume zonder kleine steekproeven te overschatten.", prompt: "Implementeer SellerScorer van 0-100 met configureerbare formule voor rating en beoordelingsvolume, veilig gedrag bij ontbrekende data en duidelijke scorecomponenten. Zorg dat 100% met 3 reviews niet automatisch beter scoort dan 99,7% met 12.000 reviews. Voeg tests en documentatie toe, rapporteer en wacht op goedkeuring." },
  { id: 15, phase: "Fase 3 · Businesslogica", title: "DealScorer en analysepipeline", summary: "Combineer totale prijs, korting en onderliggende confidences tot een verklaarbare dealbeslissing.", prompt: "Implementeer total_price, discount_percentage en DealScorer met configureerbare startgewichten 45/25/15/15 voor korting, match confidence, price confidence en seller score. Toon iedere component, warnings en rejection reasons. Orkestreer de bestaande engines in een testbare analysepipeline met dependency injection. Voeg tests toe, rapporteer en wacht op goedkeuring." },
  { id: 16, phase: "Fase 4 · API", title: "Analyze API", summary: "Stel de volledige listinganalyse beschikbaar via een stabiel, versieerbaar contract.", prompt: "Bouw POST /api/v1/listings/analyze met Pydantic request/response-modellen rond het universele listingmodel en de analysepipeline. Neem alle velden uit het plan op, voeg consistente foutafhandeling en OpenAPI-voorbeelden toe en test succes-, afwijzings- en foutpaden. Houd routers vrij van businesslogica. Rapporteer en wacht op goedkeuring." },
  { id: 17, phase: "Fase 4 · API", title: "Lees- en beheer-API's", summary: "Voeg deals, cards, watchlists en settings toe met validatie en veilige defaults.", prompt: "Implementeer GET deals, deal detail, cards, watchlists CRUD en settings GET/PUT conform het plan. Voeg paginering en filters toe waar lijsten dit nodig hebben, valideer alle invoer en test autoritatieve repository-interacties. Breid /health alleen uit met zinvolle dependency-status. Rapporteer en wacht op goedkeuring." },
  { id: 18, phase: "Fase 5 · Marketplace", title: "eBay-adapter", summary: "Integreer de officiele eBay API achter een verwisselbare marketplace-interface.", prompt: "Maak een marketplace-adapterinterface en implementeer eBay als eerste adapter via de officiele API. Vertaal responses naar het universele listingmodel, respecteer rate limits en paginering, scherm credentials af en voeg contracttests met gemockte responses toe. Voeg geen scraping toe. Rapporteer benodigde gebruikersconfiguratie en wacht op goedkeuring." },
  { id: 19, phase: "Fase 6 · Automatisering", title: "n8n scanworkflow", summary: "Plan scans, lees watchlists, doorloop eBay-resultaten en roep de analyse-API aan.", prompt: "Maak en exporteer de eerste n8n-workflow: configureerbare schedule trigger, actieve watchlists ophalen, eBay-searches, iteratie, normalisatie, POST /listings/analyze, resultaatverwerking, foutafhandeling en notificatievoorbereiding. Houd complexe logica in FastAPI, respecteer rate limits en log scanruns. Test met veilige fixtures, rapporteer en wacht op goedkeuring." },
  { id: 20, phase: "Fase 7 · Frontend", title: "App-shell en scannerstatus", summary: "Maak navigatie en een live statuspagina met scans, tellingen, fouten en API-status.", prompt: "Bouw de frontend app-shell met navigatie voor Deals, Watchlists, Cards, Settings en Scanner status. Implementeer eerst de Scanner status met laatste/volgende scan, listing- en dealtellingen, fouten en marketplace-API-status. Zorg voor responsive en toegankelijke states voor laden, leegte en fouten. Test build en kerninteracties, rapporteer en wacht op goedkeuring." },
  { id: 21, phase: "Fase 7 · Frontend", title: "Deals-overzicht en detail", summary: "Toon alle prijs-, match- en verkopersinformatie zonder de score als black box te presenteren.", prompt: "Implementeer Deals-overzicht en Deal-detail met alle velden uit het plan, filters, sortering, externe advertentielink en duidelijke score-uitleg. Maak onbekende sellerdata expliciet en gebruik totale aankoopprijs. Voeg responsive, toegankelijke laad-, lege- en foutstates en frontendtests toe. Rapporteer en wacht op goedkeuring." },
  { id: 22, phase: "Fase 7 · Frontend", title: "Watchlists, Cards en Settings", summary: "Maak de beheerinterfaces voor zoekdoelen, kaartdata en configureerbare drempels en gewichten.", prompt: "Implementeer Watchlists CRUD met alle geplande filters, Cards-overzicht en Settings voor kortingsdrempel, scaninterval en Deal Score-gewichten. Voeg client- en servervalidatie, bevestiging bij verwijderen en duidelijke succes/foutfeedback toe. Test de kernflows, rapporteer en wacht op goedkeuring." },
  { id: 23, phase: "Vrijgave · Kwaliteit", title: "End-to-end keuring en verbeterbacklog", summary: "Bewijs de volledige lokale keten en leg alleen daarna uitbreidingen vast voor Fase 8.", prompt: "Voer een volledige end-to-end keuring uit van Docker Compose, database-migraties, eBay fixture-inname, n8n-workflow, analysepipeline, opslag en frontendweergave. Controleer logging op secrets, draai alle tests en documenteer installatie, configuratie, herstel en bekende beperkingen. Los releaseblokkerende fouten op. Maak daarna een geprioriteerde Fase 8-backlog zonder die verbeteringen al te implementeren. Rapporteer en wacht op definitieve goedkeuring." }
];

const labels = { done: "Afgerond", approval: "Ter goedkeuring", planned: "Gepland" };
const saved = JSON.parse(localStorage.getItem("pokemon-scanner-progress") || "{}");
steps.forEach(step => { if (saved[step.id]) step.status = saved[step.id]; if (!step.status) step.status = "planned"; });

const list = document.querySelector("#roadmap-list");
const escapeHtml = value => value.replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" }[char]));

function render() {
  list.innerHTML = steps.map(step => `
    <article class="step-card" data-id="${step.id}" data-status="${step.status}">
      <div class="step-number">${String(step.id).padStart(2, "0")}</div>
      <div>
        <p class="phase">${step.phase}</p>
        <h3 class="step-title">${step.title}</h3>
        <p class="summary">${step.summary}</p>
        <details class="step-details">
          <summary>Volledige prompt tonen</summary>
          <div class="prompt-box">${escapeHtml(step.prompt)}</div>
          <button class="copy-prompt" data-copy="${step.id}" type="button">Prompt kopieren</button>
        </details>
      </div>
      <div class="status-control">
        <span class="status-badge">${labels[step.status]}</span>
        <select class="status-select" data-status-select="${step.id}" aria-label="Status van stap ${step.id}">
          <option value="planned" ${step.status === "planned" ? "selected" : ""}>Gepland</option>
          <option value="approval" ${step.status === "approval" ? "selected" : ""}>Ter goedkeuring</option>
          <option value="done" ${step.status === "done" ? "selected" : ""}>Afgerond</option>
        </select>
      </div>
    </article>`).join("");
  updateSummary();
  applyFilter(document.querySelector(".filter.active")?.dataset.filter || "all");
}

function updateSummary() {
  const counts = { done: 0, approval: 0, planned: 0 };
  steps.forEach(step => counts[step.status]++);
  const percent = Math.round((counts.done / steps.length) * 100);
  document.querySelector("#done-count").textContent = counts.done;
  document.querySelector("#active-count").textContent = counts.approval;
  document.querySelector("#planned-count").textContent = counts.planned;
  document.querySelector("#progress-percent").textContent = `${percent}%`;
  document.querySelector("#progress-bar").style.width = `${percent}%`;
  const next = steps.find(step => step.status === "approval") || steps.find(step => step.status === "planned");
  document.querySelector("#current-gate-text").textContent = next ? `Stap ${next.id}: ${next.title}` : "Alle stappen afgerond";
}

function applyFilter(filter) {
  document.querySelectorAll(".step-card").forEach(card => card.classList.toggle("hidden", filter !== "all" && card.dataset.status !== filter));
}

list.addEventListener("change", event => {
  const select = event.target.closest("[data-status-select]");
  if (!select) return;
  const step = steps.find(item => item.id === Number(select.dataset.statusSelect));
  step.status = select.value;
  localStorage.setItem("pokemon-scanner-progress", JSON.stringify(Object.fromEntries(steps.map(item => [item.id, item.status]))));
  render();
});

list.addEventListener("click", async event => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const step = steps.find(item => item.id === Number(button.dataset.copy));
  await navigator.clipboard.writeText(step.prompt);
  button.textContent = "Gekopieerd";
  setTimeout(() => { button.textContent = "Prompt kopieren"; }, 1400);
});

document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".filter").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  applyFilter(button.dataset.filter);
}));

document.querySelector("#reset-progress").addEventListener("click", () => {
  localStorage.removeItem("pokemon-scanner-progress");
  steps.forEach(step => step.status = step.id <= 1 ? "done" : step.id === 2 ? "approval" : "planned");
  render();
});

render();
