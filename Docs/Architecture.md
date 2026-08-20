# Architectuur — Pokémon Deal Scanner

Status: **goedgekeurd op 20 augustus 2026**  
Hoort bij: **stap 1 van de bouwroute**  
Bron: `Docs/PlanVanAanpak.txt`

## 1. Doel en afbakening

De Pokémon Deal Scanner wordt een lokale, modulaire applicatie die advertenties ophaalt, normaliseert, analyseert en als mogelijke deal toont. De eerste marketplace is eBay. Nieuwe marketplaces moeten later via adapters toegevoegd kunnen worden zonder de analyse- of frontendlogica te herschrijven.

De applicatie bestaat uit vier hoofdservices:

1. **n8n** plant scans en regelt externe API-aanroepen en workflowbesturing.
2. **FastAPI** bevat alle businesslogica en biedt een versieerbare API.
3. **PostgreSQL** bewaart alle persistente domein- en scandata.
4. **Next.js** biedt het lokale dashboard en de beheerinterface.

Docker Compose start en verbindt deze services als één lokaal systeem.

## 2. Architectuuroverzicht

```text
Gebruiker
   |
   v
Next.js frontend  ---- HTTP/JSON ---->  FastAPI backend
                                             |
                                             v
                                        PostgreSQL
                                             ^
                                             |
n8n scheduler/workflows ---- HTTP/JSON ------+
   |
   v
Marketplace-adapters / externe API's
   |
   v
eBay API (eerste implementatie)
```

### Hoofdgegevensstroom

1. n8n start een scan op het configureerbare interval.
2. n8n vraagt actieve watchlists op bij FastAPI.
3. n8n genereert per watchlist marketplace-zoekopdrachten.
4. Een marketplace-integratie haalt advertenties op via de officiële API.
5. Marketplace-data wordt naar een universeel listingcontract vertaald.
6. n8n stuurt iedere listing naar `POST /api/v1/listings/analyze`.
7. FastAPI filtert, matcht en scoort de listing.
8. FastAPI schrijft listings, prijsobservaties, analyse-uitkomsten en deals transactioneel naar PostgreSQL.
9. n8n verwerkt de response en bereidt bij een deal eventueel een notificatie voor.
10. De frontend leest deals, status, cards, watchlists en settings via FastAPI.

De frontend en n8n maken nooit rechtstreeks verbinding met PostgreSQL.

## 3. Verantwoordelijkheden per service

### 3.1 n8n

n8n is verantwoordelijk voor:

- geplande en handmatige scanstarts;
- het ophalen van actieve watchlists via FastAPI;
- externe marketplace-API-aanroepen;
- paginering en iteratie over resultaten;
- eenvoudige retries en rate-limit-wachttijden;
- het aanroepen van de analyse-API;
- workflowfouten en scanrun-status;
- voorbereiding van toekomstige notificaties.

n8n bevat niet:

- kaartmatching of fuzzy matching;
- prijs-, seller- of dealberekeningen;
- duplicate detection;
- conditionele domeinregels;
- omvangrijke Python- of JavaScript-scripts.

### 3.2 FastAPI-backend

FastAPI is het enige toegangspunt tot domeinlogica en databasegegevens. De backend is verantwoordelijk voor:

- listingnormalisatie na het universele invoercontract;
- false-positive filtering;
- kaart-, set-, variant-, taal-, conditie- en gradingherkenning;
- marktwaardebepaling;
- totale-prijs- en kortingsberekening;
- seller-, confidence- en deal scoring;
- duplicate detection en statusovergangen;
- CRUD voor watchlists en settings;
- opslag van scanresultaten;
- versieerbare API-contracten;
- consistente validatie en foutafhandeling.

Routers vertalen alleen HTTP naar use-cases. Businesslogica staat in services en is zonder HTTP of database testbaar.

### 3.3 PostgreSQL

PostgreSQL is de enige persistente gegevensbron voor:

- kaarten en prijsidentiteiten;
- listings en hun actuele status;
- sellers;
- prijsobservaties;
- deals en scorecomponenten;
- watchlists;
- scannerinstellingen;
- scanruns en samenvattende foutstatus.

Belangrijke regels worden waar mogelijk ook door databaseconstraints beschermd. Voorbeelden zijn unieke externe listing-ID's per marketplace, geldige scorebereiken en referentiële integriteit.

### 3.4 Next.js-frontend

De frontend is verantwoordelijk voor presentatie en gebruikersinteractie:

- Deals-overzicht en Deal-detail;
- Watchlists beheren;
- Cards bekijken;
- scannerinstellingen beheren;
- Scanner status tonen;
- laad-, lege- en foutstatussen;
- uitleg van iedere onderliggende score.

De frontend berekent geen autoritatieve marktwaarde of Deal Score. Eventuele berekeningen in de browser zijn uitsluitend voor directe invoerfeedback; FastAPI blijft leidend.

## 4. Belangrijke technische keuzes

### 4.1 Backend

- **Python 3 met `pyproject.toml`** als centrale definitie voor dependencies, pytest en tooling.
- **FastAPI** voor HTTP en automatische OpenAPI-documentatie.
- **Pydantic Settings** voor gevalideerde omgevingsconfiguratie.
- **SQLAlchemy 2.x-stijl** met expliciete sessions en typed declarative models.
- **Alembic** als enige mechanisme voor structurele databasewijzigingen.
- **pytest** met unit-, repository- en API-integratietests.
- **`Decimal`** voor alle geldbedragen; geen `float` voor prijzen of marktwaarde.
- **UTC** voor opslag van alle tijdstempels. Lokale tijdconversie gebeurt alleen in de presentatie.
- Synchrone database-interactie in de eerste versie. Dit houdt de implementatie eenvoudig en voorspelbaar; de externe scanparalleliteit wordt door n8n beheerd.

### 4.2 Frontend

- **Next.js met TypeScript** voor typeveilige UI-ontwikkeling.
- De **App Router** voor pagina- en layoutstructuur.
- FastAPI is de autoritatieve API; de frontend spreekt PostgreSQL of marketplace-API's niet rechtstreeks aan.
- Server-side ophalen waar dat de eerste paginaweergave verbetert; clientcomponenten alleen voor interactieve formulieren, filtering en lokale UI-state.
- Een kleine API-clientlaag voorkomt verspreide URL's en afwijkende foutafhandeling.
- Geld-, datum- en percentageformattering gebruikt locale-aware formatters.

### 4.3 Containers en netwerk

- Eén `docker-compose.yml` in de projectroot.
- Eén intern Docker-netwerk, voorlopig `scanner-network`.
- Servicenamen zijn tevens interne DNS-namen:
  - `postgres:5432`
  - `backend:8000`
  - `frontend:3000`
  - `n8n:5678`
- Alleen poorten die de gebruiker lokaal nodig heeft worden naar de host gepubliceerd.
- De database hoeft standaard niet buiten Docker bereikbaar te zijn.
- PostgreSQL- en n8n-data krijgen benoemde volumes.
- Containers krijgen gerichte health checks; Compose-afhankelijkheden gebruiken service-health waar dit relevant is.
- Iedere service krijgt een eigen Dockerfile. Images draaien waar praktisch als niet-rootgebruiker.

### 4.4 Configuratie en secrets

- `.env.example` bevat alle vereiste sleutels met veilige voorbeeldwaarden of lege placeholders.
- Een lokale `.env` bevat echte waarden en staat in `.gitignore`.
- API-keys, wachtwoorden en tokens staan nooit in code, workflowexports, tests, fixtures of logs.
- n8n-credentials worden via de credential store van n8n of omgevingsvariabelen beheerd, niet hardcoded in workflow-JSON.
- Startup faalt met een duidelijke melding als verplichte configuratie ontbreekt.
- Instelbare gebruikerswaarden, zoals minimale korting en scoregewichten, worden uiteindelijk in PostgreSQL opgeslagen. Infrastructurele secrets blijven omgevingsvariabelen.

## 5. Domeingrenzen

De backend wordt opgedeeld in lagen:

```text
API routers
   |
Application use-cases
   |
Domain services en modellen
   |
Repository-interfaces
   |
SQLAlchemy-repositories / externe adapters
```

### Domeinservices

- `CardMatcher`: bepaalt de kaartidentiteit en match confidence.
- `ListingFilter`: herkent en verklaart false positives.
- `PricingEngine`: kiest vergelijkbare prijsobservaties en bepaalt marktwaarde.
- `SellerScorer`: scoort betrouwbaarheid met rating en volume.
- `DealScorer`: combineert korting en confidences met configureerbare gewichten.
- `ListingAnalyzer`: orkestreert de services en produceert één verklaarbaar analyseresultaat.

Deze services ontvangen expliciete invoer en retourneren typed resultaten. Ze importeren geen FastAPI-router en voeren niet zelfstandig databasecommits uit.

### Marketplace-grens

De rest van de applicatie kent geen eBay-specifieke JSON. Iedere marketplace-adapter levert hetzelfde interne listingmodel.

Een adaptercontract ondersteunt minimaal:

- zoeken met een universele zoekopdracht;
- paginering;
- rate-limitinformatie;
- normalisatie naar het interne listingmodel;
- het ophalen van beschikbare seller-indicatoren;
- gestandaardiseerde integratiefouten.

De eerste adapter is `EbayAdapter`. Latere adapters kunnen naast eBay bestaan zonder wijzigingen aan `CardMatcher`, `PricingEngine`, `DealScorer` of de API-response.

## 6. Universeel listingcontract

Een genormaliseerde listing bevat minimaal:

- marketplace;
- external_listing_id;
- title;
- description;
- url;
- image_url;
- item_price;
- shipping_cost;
- total_price;
- currency;
- condition;
- language;
- graded;
- grading_company;
- grade;
- seller_external_id;
- seller_feedback_percentage;
- seller_feedback_count;
- first_seen_at;
- last_seen_at.

Bedragen worden intern als `Decimal` verwerkt. `total_price` wordt autoritatief door de backend bepaald als itemprijs plus bekende kosten. Raw en graded kaarten krijgen verschillende prijsidentiteiten.

## 7. API-architectuur

Alle productendpoints vallen onder `/api/v1`. `GET /health` blijft onversieerbaar en geschikt voor infrastructuurcontroles.

De eerste API bevat:

- `GET /health`
- `POST /api/v1/listings/analyze`
- `GET /api/v1/deals`
- `GET /api/v1/deals/{id}`
- `GET /api/v1/cards`
- `GET /api/v1/watchlists`
- `POST /api/v1/watchlists`
- `PUT /api/v1/watchlists/{id}`
- `DELETE /api/v1/watchlists/{id}`
- `GET /api/v1/settings`
- `PUT /api/v1/settings`

### API-regels

- Pydantic-modellen scheiden API-contracten van SQLAlchemy-modellen.
- Lijsten krijgen paginering en expliciete filters.
- Fouten krijgen een consistente foutcode, leesbare boodschap en optionele veldinformatie.
- Interne exceptions en secrets verschijnen nooit in responses.
- Analyse-uitkomsten tonen altijd onderliggende scores, warnings en rejection reasons.
- Writes worden per use-case transactioneel uitgevoerd.

## 8. Database- en transactiestrategie

Het precieze schema wordt in stap 8 ontworpen. De architectuur legt nu deze regels vast:

- `marketplace + external_listing_id` is uniek voor listings.
- Prijswijzigingen worden als relevante listingwijziging herkend en opnieuw geanalyseerd.
- Ongewijzigde listings worden niet onnodig opnieuw geanalyseerd.
- Verdwenen listings krijgen een statuswijziging en worden niet fysiek verwijderd.
- Dealrecords bewaren de gebruikte scorecomponenten zodat resultaten later verklaarbaar blijven.
- Prijsobservaties bewaren bron, prijsidentiteit en observatietijd.
- Migraties zijn reproduceerbaar en worden vóór applicatiestart uitgevoerd via een expliciete beheeractie, niet stilzwijgend vanuit webworkers.
- Eén analyseverwerking gebruikt één transactie voor samenhangende listing-, observatie- en dealupdates.

## 9. Health checks en opstartgedrag

### PostgreSQL

- Container-health: PostgreSQL accepteert verbindingen.

### FastAPI

- Liveness: het proces reageert op `GET /health`.
- Dependency-status: de response meldt afzonderlijk of PostgreSQL bereikbaar is.
- Een niet-bereikbare database mag geen vals gezonde totaalsituatie opleveren.

### n8n

- Container-health: de HTTP-service is bereikbaar.
- Een mislukte marketplace-call wordt als workflowfout geregistreerd zonder credentials te loggen.

### Frontend

- Container-health: de HTTP-root reageert.
- De statuspagina toont backend-onbereikbaarheid expliciet.

### Compose

- PostgreSQL wordt eerst gezond.
- Backend start daarna en controleert configuratie en databasebereikbaarheid.
- n8n en frontend kunnen vervolgens starten en de backend via `http://backend:8000` bereiken.

## 10. Logging en foutafhandeling

De backend gebruikt gestructureerde logging met minimaal:

- UTC-timestamp;
- logniveau;
- service;
- eventnaam;
- request- of correlation-ID indien beschikbaar;
- marketplace en externe listing-ID wanneer relevant;
- scanrun-ID wanneer relevant.

Vaste eventnamen omvatten minimaal:

- `scan_started`
- `scan_completed`
- `marketplace_api_error`
- `fastapi_error`
- `database_error`
- `listing_rejected`
- `listing_matched`
- `deal_detected`

Tokens, wachtwoorden, authorization headers en volledige ongefilterde externe responses worden nooit gelogd. Verwachte domeinafwijzingen zijn geen serverfouten; ze worden als verklaarbaar resultaat of warning behandeld.

## 11. Teststrategie

### Unit-tests

- CardMatcher;
- PricingEngine;
- totale prijs en kortingspercentage;
- SellerScorer;
- DealScorer;
- false-positive filtering;
- raw/graded scheiding.

### Repositorytests

- constraints en relaties;
- duplicate detection;
- prijswijzigingen;
- listingstatus-overgangen;
- transactierollback.

### API-tests

- validatie en foutcontracten;
- analyze-response;
- deals, cards, watchlists en settings;
- health bij gezonde en falende dependencies.

### Adapter- en workflowtests

- eBay-responsefixtures zonder live credentials;
- contracttests voor normalisatie;
- rate-limit- en foutscenario's;
- n8n-workflow met gecontroleerde testdata.

### End-to-end

- volledige Docker Compose-start;
- database-migratie;
- testlisting via de workflow naar FastAPI;
- opslag en weergave in het frontenddashboard.

## 12. Definitieve doelstructuur

```text
PokemonScanner/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── Docs/
│   ├── PlanVanAanpak.txt
│   └── Architecture.md
├── backend/
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── dependencies.py
│   │   │   └── v1/
│   │   │       ├── router.py
│   │   │       └── endpoints/
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── errors.py
│   │   │   └── logging.py
│   │   ├── db/
│   │   │   ├── base.py
│   │   │   ├── session.py
│   │   │   └── repositories/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── card_matcher.py
│   │   │   ├── listing_filter.py
│   │   │   ├── pricing_engine.py
│   │   │   ├── seller_scorer.py
│   │   │   ├── deal_scorer.py
│   │   │   └── listing_analyzer.py
│   │   └── marketplaces/
│   │       ├── base.py
│   │       └── ebay.py
│   └── tests/
│       ├── unit/
│       ├── integration/
│       └── fixtures/
├── frontend/
│   ├── Dockerfile
│   ├── package.json
│   ├── next.config.ts
│   ├── public/
│   └── src/
│       ├── app/
│       │   ├── deals/
│       │   ├── watchlists/
│       │   ├── cards/
│       │   ├── settings/
│       │   └── scanner-status/
│       ├── components/
│       ├── lib/
│       │   ├── api-client.ts
│       │   └── formatters.ts
│       └── types/
├── n8n/
│   └── workflows/
│       └── README.md
└── progress-site/
    ├── index.html
    ├── styles.css
    └── app.js
```

Niet alle doelmappen worden meteen aangemaakt. Iedere bouwstap voegt alleen de structuur toe die op dat moment daadwerkelijk gebruikt en getest wordt.

## 13. Besluiten voor latere stappen

De volgende onderwerpen worden bewust pas in hun eigen goedkeuringsstap definitief uitgewerkt:

- exacte databasekolommen, relaties en indexen;
- de formule en kalibratie van confidence- en seller scores;
- de concrete eBay-authenticatiestroom en API-querymapping;
- notificatiekanalen;
- deployment buiten de lokale Docker-omgeving;
- extra marketplaces;
- geavanceerde historische prijsweging.

## 14. Acceptatiecontrole stap 1

- [x] Verantwoordelijkheden van n8n, FastAPI, PostgreSQL en Next.js zijn gescheiden.
- [x] De hoofdgegevensstroom is beschreven.
- [x] De marketplace-adaptergrens is vastgelegd.
- [x] Configuratie- en secretstrategie zijn beschreven.
- [x] Health checks en opstartvolgorde zijn beschreven.
- [x] Logging- en foutafhandelingsregels zijn beschreven.
- [x] Teststrategie is beschreven.
- [x] De definitieve doelstructuur is vastgelegd.
- [x] Er is nog geen applicatiecode geschreven.

Dit document is goedgekeurd. Stap 2, **Repositorybasis en configuratie**, mag worden uitgevoerd.
