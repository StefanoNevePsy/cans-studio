# Mappa del codice

Usare il nome del simbolo con `rg -n`: i numeri di riga di `App.tsx` cambiano
spesso. Per il contesto di lavoro e la riproduzione, partire da [HANDOFF.md](HANDOFF.md).

| Area | File e simboli da cercare | Dipendenze |
| --- | --- | --- |
| Avvio e modalità | [src/main.tsx](src/main.tsx), `App`, `Workspace`, `publicDemo`, `demoState` in [src/App.tsx](src/App.tsx) | Vite avvia React e registra il back Android. Il modo Vite `demo` forza lo spazio fittizio. |
| Catalogo clinico | [src/cansData.ts](src/cansData.ts), `instruments`, `getInstrument`, `opensModule` | ID stabili di strumenti, domini e item (titoli ed etichette con accenti italiani). Gli ID collegano risposte, backup, hint e regole. |
| Applicabilità e copertura | [src/scoring.ts](src/scoring.ts), `ageAt`, `applicability`, `completeCoverage` | Restituisce domini filtrati, ID applicabili, ID con applicabilità incerta e copertura. Gli item storici restano nella mappa delle risposte. |
| Compilazione | [src/App.tsx](src/App.tsx), `AssessmentContextBar`, `ScoringView`, `ScoreRow`, `InlineModuleBlock`, `setScore`, `updateAdministration` | Stato per fonte e per T, conteggio compilati/totali per dominio e toggle *Solo non compilati*. I moduli filtrati si aprono sotto l'item che li ha attivati. |
| Fusione | `sourceEvidence` in [src/scoring.ts](src/scoring.ts) e `startFusion`, `saveFusion`, `FusionDialog`, `FusionDraft`, `fusionScores`, `canFinalize`, `isFinal` in [src/App.tsx](src/App.tsx) | Propone risposte esplicite, toggle *Solo punteggi discordanti*, pulsante *Riprendi note fonti*, `finalNotes` editabile e firma per item delle fonti/note. |
| Risultati, stelle, confronto | [src/App.tsx](src/App.tsx), `ResultsView`, `getNeedBands`, `getStrengthPoints`, `CansNeedStarChart`, `StrengthsStarChart`, `ChartBackground`, `StackedDomainChart`, `wrapAxisLabel`, `polarPointAt`, `CompareView`; `compareScore` in [src/scoring.ts](src/scoring.ts) | Grafici SVG con wrapping etichette e tooltip interattivi, stampa PDF (`@media print` in [src/styles.css](src/styles.css)), metriche TCOM, stella punti di forza sovrapposta e filtro *Solo item variati*. |
| Archivio e migrazione | [src/App.tsx](src/App.tsx), `StoredState`, `sanitizeState`, `parseState`, `loadState`, `mergeById`, `ArchiveView` | `Patient → Assessment (T) → Administration (fonte)`. Schema scritto v4, lettura v3/v4. Verificare identità, note e zeri espliciti prima di cambiare il formato. |
| Backup ed export | [src/App.tsx](src/App.tsx), `encryptBackup`, `decryptBackup`, `importEncryptedBackup`, `exportExcel`, `exportScoreLabel`, `exportChartsPng`, `downloadSvgPng` | Backup di formato v1 con Web Crypto. Excel da workbook. PNG da SVG con `<style>` inline del tema corrente. |
| Hint e manuali | [src/itemDetails.json](src/itemDetails.json), `openItemInfo`, `ItemInfoDialog`, `ItemReferenceDialog`; [scripts/audit-manual-guidance.py](scripts/audit-manual-guidance.py) | JSON locale indicizzato per ID, con pagina, descrizione e testi per punteggio. Lo script usa `pdfplumber` e `pypdf`. Per estrarre servono i PDF locali nei percorsi configurati in `MANUALS`. Usare `validate` per controllare i dati, `generate` riscrive il JSON. |
| Interfaccia | [src/styles.css](src/styles.css), [DESIGN.md](DESIGN.md), [PRODUCT.md](PRODUCT.md) | Token, tema chiaro/scuro, layout, modali e breakpoint. Controllare desktop e mobile sui flussi modificati. |
| Test | [tests/scoring.test.mjs](tests/scoring.test.mjs), [package.json](package.json) | Node test runner e Vite SSR per caricare TypeScript e funzioni di backup (`demoState` inclusa). I test coprono scoring, soglie, fusione, caso Luca a 3 fonti, confronto e backup storico. |
| Web e Android | [vite.config.mjs](vite.config.mjs), [pages.yml](.github/workflows/pages.yml), [capacitor.config.ts](capacitor.config.ts), [src/capacitorBackButton.ts](src/capacitorBackButton.ts) | Vite produce `dist/`, consumata da Pages e Capacitor. Pages usa `build:demo` su questo branch. Android usa la build locale con le risorse in `resources/` e il progetto nativo in `android/`. |

Flusso da seguire per un bug di punteggio: ID in `cansData.ts` → risposta
nella fonte → `applicability` → `sourceEvidence` e fusione → `fusionScores`
→ risultati, confronto ed export. Per i bug di import partire invece da
`decryptBackup` e `parseState`, poi seguire il merge verso l'archivio.
