# Handoff CANS Studio

Stato verificato l'11 dicembre 2026 sul branch `demo/scoring-integrity`. La correzione della demo parte dal commit `be8d737` e include l'ampliamento del caso demo di Luca e i miglioramenti di usabilità, grafici, stampa ed export. La versione pubblicata deriva ancora da `main` (`ff4a4f4` alla verifica). Controllare il branch e il remoto prima di intervenire: il workflow Pages pubblica al push su `main` e può essere avviato manualmente.

## Da dove partire

1. Leggere questo file e la [mappa del codice](CODE_MAP.md).
2. Controllare `git status -sb` e `git log -5 --oneline`. Cercare i simboli
   indicati nella mappa con `rg -n` e leggere blocchi mirati di `App.tsx`.
3. Eseguire `npm ci` se mancano le dipendenze. Con Node 22+, usare
   `npm test` e `npm run build` per modifiche al codice. Per modifiche a demo,
   import dei manuali o distribuzione, eseguire anche `npm run build:demo`
   e ispezionare il contenuto di `dist`.
4. `npm run dev` apre l'archivio locale e consente di entrare nella demo dal
   pulsante **Apri demo di Nora**. Nora è predisposta come bozza per provare
   compilazione e fusione; Luca ha due T finali (`T0` e `T1`), ciascuno ottenuto
   dalla fusione di 3 fonti (*Famiglia (madre)*, *Scuola (coordinatrice)*
   parziale, *Colloquio clinico (Luca)*) con note per item, discordanze risolte
   e sintesi d'équipe, così da mostrare **Risultati finali**, **Fusione**,
   **Archivio** e **Confronto** (`T0 → T1`). Per controllare l'artefatto
   destinato a Pages, usare `npm run build:demo` seguito da `npm run preview`.

## Regole da preservare

- I punteggi usano `undefined` per una risposta mancante. Lo zero esplicito
  conta nella copertura, può indicare una forza utile e corrisponde a **No**
  negli item binari. N/A deriva dall'applicabilità. In caso di informazioni
  insufficienti, l'applicabilità resta da confermare.
- L'applicabilità usa età alla data del T, caregiver, collocamento e risposte
  di screening. Il contesto è del T, mentre le soglie si calcolano sulle
  risposte della vista corrente. I punteggi storici fuori ambito restano salvati.
- In fusione, 2/vuoto propone 2 come unica fonte valutata. 1/2 richiede una
  scelta motivata. Le decisioni hanno una firma per item delle fonti, delle
  risposte e delle note. Se cambia la firma, la scelta va rivista.
- Una bozza si può salvare e riaprire. La finalizzazione richiede copertura
  completa degli item applicabili, nessuna condizione in sospeso e motivazioni
  per le discordanze. Le stelle sono descrittive. Il confronto usa risposte
  esplicite della stessa edizione e segnala le coppie mancanti.
- L'archivio locale è in `localStorage` in chiaro. Excel è nominativo e i PNG
  sono in chiaro. Il backup usa passphrase e conserva la compatibilità con i
  dati v3/v4. Le vecchie fusioni vengono trattate come bozze da rivedere e
  gli zeri salvati restano intatti. Usare solo dati fittizi nei test e negli
  allegati condivisi.
- La demo pubblica usa dati fittizi in memoria, salta il caricamento
  dell'archivio ed esclude il JSON dei manuali dagli asset. La build locale
  consente di consultare e modificare gli hint. Conservare il link ufficiale
  nella demo e verificare la separazione dopo modifiche al build.

## Verifiche e decisioni aperte

- **Riproduzione rapida.** Nora, 9 anni, CANS 5–17+. Famiglia = 2 nella fonte
  Famiglia, vuoto nella fonte Scuola. La fusione mostra 1/80, una sola fonte,
  nessuna Transizione e finale disabilitato. Impostare 1 nella seconda fonte,
  motivare la scelta e riaprire la bozza. Completare gli item applicabili
  prima di salvare il finale. Con Famiglia vuoto a T1, il confronto mostra
  «Non confrontabile».
- **Ultime verifiche della correzione.** Otto test di regressione (`npm test`,
  inclusa la verifica della fusione a 3 fonti di Luca), `npm run build` locale e
  `npm run build:demo` con controllo che `dist/assets` escluda `itemDetails.json`.
  Verifica visiva live via Chrome DevTools MCP non eseguita su questo host
  perché il debug remoto di Chrome non era attivo (`DevToolsActivePort` assente).
  Il giro del backup automatico usa una copia fittizia cifrata dello schema v3.
- **TCOM Italia.** Confermare le condizioni di inclusione in Transizione tra
  16 e 21 anni, le dieci righe della griglia rispetto agli otto item descritti
  e il rinvio ad Aderenza al farmaco quando Cure mediche è chiuso. L'app
  richiede una verifica esplicita nella fascia. Restano aperti il permesso di
  ripubblicare gli estratti e la disponibilità di un modello ufficiale di
  scambio. DP/ASP e un export per ricerca sono fuori dalla correzione corrente.
  [Manuali ufficiali TCOM Italia](https://www.tcomitalia.com/strumenti)

## Lavoro con più agenti

Assegnare una responsabilità e un elenco di file per incarico, indicando il
commit di partenza e il test atteso. Esempio: scoring in `scoring.ts` e test,
interfaccia in `App.tsx` e `styles.css`, distribuzione nel workflow Pages.
`App.tsx` contiene anche backup, fusione ed export: dare a un agente il ruolo
di integratore quando più interventi toccano lo stesso file. Per modifiche
parallele usare branch o worktree distinti e integrare con Git.

Chiedere a ogni agente un resoconto breve con simboli e file cambiati, comando
di verifica e risultato, assunzioni e punti ancora aperti. Raccogliere una
sola verifica finale sul branch integrato, oltre ai test mirati dei singoli
interventi. Aggiornare questa nota se cambiano i vincoli o la procedura di
pubblicazione.
