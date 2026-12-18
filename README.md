# Flygjournal för Stockholms Segelflygklubb

Digital flygjournal med svensk tid, en journal per datum och en rad per flygning. Databasen skapas på datorn. Exempelläget är fristående och använder endast fiktiva uppgifter i webbsidans minne.

## Visningsläge

Mörkt läge är förvalt. Växla till **Solläge** på startsidan eller i journalens sidhuvud för ljus bakgrund och kraftigare text. Valet sparas i webbläsaren. Klockan visar timmar och minuter. Tidsregistrering använder fortfarande klockslaget vid tryck.

## Hämta projektet

[Ladda ner ZIP från GitHub](https://github.com/Tjabo125/Flygjournal/archive/refs/heads/main.zip) och packa upp filen. Installera [Node.js 24](https://nodejs.org/) och öppna en terminal i mappen som innehåller `package.json`. Projektet startar med en egen tom databas. Den sparade journalen och inloggningen på klubbens webbplats följer inte med.

## Starta

Öppna PowerShell i den här mappen och kör `.\dev.ps1`. Skriptet använder installerad Node.js eller versionen som följer med Codex. Med Node.js 24 fungerar också `node scripts/dev.mjs`. Inga paket behöver installeras.

- [Öppna journalen](http://127.0.0.1:8787/)
- [Prova med exempeldata](http://127.0.0.1:8787/?demo)

Avsluta med Ctrl+C. Välj en annan port med `$env:PORT = 8788` före start vid behov.

## Registrera en flygdag

1. Välj flygklubb och sedan Pilot eller Segelflygledare. Välj **Annan flygklubb** för att ange en egen klubb. Namnet sparas i den här webbläsaren. Via **Byt klubb eller roll** kommer du tillbaka till startsidan. Välj datum och fyll i funktionärerna. Kontrollera att exempelläget är avstängt för uppgifter som ska sparas.
2. Välj **Registrera flygning**. Fyll i pilotens namn, flygplanets registrering och typ av flygning. Raden visas som **Väntar**. Välj **Välj bogserflygplan** och skriv in registreringen eller välj ett tidigare använt bogserflygplan från dagen.
3. Tryck på **Registrera start** när ekipaget startar. Tryck sedan på **Registrera landning** i kolumnen för respektive flygplan. Varje knapp sparar direkt klockslaget i timmar och minuter enligt enhetens klocka i svensk tidszon. Knapparna gäller dagens datum. Landningarna kan registreras i valfri ordning.
4. Klicka på pilotens namn för att ändra uppgifter, registrera landningar i valfri ordning, fylla i lärarsignatur och anmärkningar eller ta bort en felaktig rad.
5. **Exportera CSV** tar med samtliga rader på valt datum oavsett aktuellt sökfilter. Flygtid och bogsertid räknas i hela minuter från start till respektive sparad landning.

Vid EK- eller DK-skolning, utbildning mot flygcertifikat, övrig utbildning med lärare och provlektion visas ett valfritt lärarfält. Välj bland dagens lärare eller skriv in ett nytt namn. När inga lärare finns ännu kan du skriva direkt. Namnet sparas per flygning och följer med i CSV-filen. Vid byte till annan flygningstyp utan lärarval tas lärarnamnet bort när du sparar.

## Avsluta dag

Som segelflygledare kan du välja **Avsluta dag** längst ner när samtliga registrerade flygningar har startat och alla berörda flygplan har landat. Ta bort inställda rader innan du låser dagen. Kontrollera klubb, datum och tider. **Avsluta och lås dagen** gör journalen permanent skrivskyddad för vald klubb och dag. Även funktionärerna låses. Läsning och export fungerar fortfarande.

## Dagens lärarflygningar

Lärarsummeringen visar antal avslutade flygningar och flygtid per lärare, flygningstyp och registrering. Vid flera rader visas även lärarens dagstotal. Tiden gäller segelflygplanet från start till landning. EK-tid hänförs till ansvarig lärare även om eleven flyger ensam. Detta är en sammanställning av utbildningsflygningar, inte en personlig loggbok för läraren.

Öppna **Dagens lärarflygningar** under flyglistan. CSV-exporten innehåller detaljraderna utan delsummor för att undvika dubbelräkning. Om lärarnamn saknas visas lärarens medlemsnummer eller **Ej angiven**. Samma namn räknas ihop oberoende av stora och små bokstäver.

## Dagens bogseringar

Fyll i det valfria namnet vid val av bogserflygplan, eller senare via redigering av flygningen. Öppna **Dagens bogseringar** under flyglistan för antal och tid per bogserpilot och registrering. Summeringen omfattar hela vald dag och kan exporteras separat. Väntande starter räknas inte. Pågående bogseringar visas som antal och räknas in i tiden först vid bogserflygplanets landning.

Samma namn med olika stora eller små bokstäver och extra mellanslag slås ihop. Ange särskiljande namn för namnar. Om namn saknas används bogserpilotens medlemsnummer när det finns, annars visas **Ej angiven**. Dagens funktionär används inte som automatisk ersättning.

## Lagring och avgränsningar

Varje klubb har en egen journal per datum. SSFK och Stockholms Segelflygklubb använder den ursprungliga journalen. För andra klubbar används namnet utan hänsyn till stora och små bokstäver eller extra mellanslag. Stavningsskillnader kan ge separata journaler. Välj Pilot för läsning av journalen och nedladdning av summeringar. Pilotvyn kontrollerar ändringar var 15:e sekund vid aktivitet och annars en gång i minuten. Dolda flikar och låsta dagar gör inga regelbundna hämtningar. En segelflygledare behöver klubbens lösenord för ändringar. Ägaren skapar lösenordet efter rollvalet vid första användningen per klubb i Sites. Lokalt görs detta separat på datorn. Ange ett unikt lösenord med minst 12 tecken. Använd **Byt klubb eller roll** när du lämnar datorn. Redigeringsrätten gäller i högst tolv timmar och hålls i flikens minne.

Journalen ligger i `data/journal.sqlite` som är undantagen från Git och byggpaket. Spara en säkerhetskopia av filen med servern avstängd. CSV är ett läsbart utdrag. Återimport saknas. 

Tiderna avser samma kalenderdag i Sverige. Klockslag före start avvisas. Skydd mot samtidiga ändringar finns per datum. Vid konflikt, kopiera osparade uppgifter och ladda om sidan innan de matas in igen.

Den lokala servern är bunden till 127.0.0.1. I Sites bestämmer publiceringsinställningarna vem som kan läsa journalerna. Ägarens e-postadress konfigureras via JOURNAL_OWNER_EMAIL i Sites. Alla som får åtkomst till sajten kan läsa journalerna för alla valbara klubbar. Revisionshistorik och verifierad elektronisk signering saknas. Lärarsignaturen är ett textfält. Stäm av journalfält och rutiner med klubben före drift.

## Utveckling

Kör `.\dev.ps1 -Test` eller `node --test`. Bygg med `node scripts/build.mjs` och kontrollera med `node scripts/validate-artifact.mjs`.

- `public/` innehåller gränssnitt och gemensam validering. `worker/` innehåller API:t.
- `GET /api/v1/journal/ÅÅÅÅ-MM-DD` returnerar revision, funktionärer och flygningar. `PUT` kräver aktiv ledarbehörighet och tar emot hela dagen med aktuell revision och returnerar en ny revision. Felaktig revision ger 409.
- `GET /api/v1/health` och `GET /openapi.json` finns kvar. Roten ger API-information när klienten begär `application/json`.
- Bygget för Sites innehåller en Worker, webbgränssnitt och D1-migration. Databasen i en driftsättning är separat från datorns SQLite-fil.

### Egen publicering

För lokal användning behövs inget Sites-konto. För en egen driftsättning i Sites ersätter du platshållaren i `.openai/hosting.json` med ditt eget projekt-ID. Konfigurera `JOURNAL_OWNER_EMAIL` som en hemlig miljövariabel för webbplatsägaren. Kontrollera åtkomsten före publicering. Om webbplatsen är offentlig kan alla läsa alla klubbars journaler. Lösenordet skyddar redigering.