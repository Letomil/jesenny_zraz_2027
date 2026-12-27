# Jesenný zraz historických skútrov 2027

Web na organizáciu jesenného zrazu, ktorý organizuje **Tatran Manet Klub** v spolupráci so **Skutr Klubom CZ** (<https://www.skutrklub.cz/>).

🌐 <https://letomil.github.io/jesenny_zraz_2027/>

## Čo stránka vie

**Pre organizátorov** (`#/org`, prihlásenie e-mailom bez hesla, len pre schválených ľudí)
- **Prehľad**: počty prihlásených, platby, obsadenosť lôžok, úlohy, nedohodnuté atrakcie, súčty tričiek
- **Harmonogram**: program po dňoch, prepojený s atrakciami a trasami, dá sa vytlačiť
- **Atrakcie**: bod na mape, stav (návrh / dohodnuté / zaplatené / zrušené), kontakt, čas na mieste, vstupné, cena, záloha, kto to má na starosti
- **Trasy**: varianty okruhov naklikané z atrakcií, kilometre po cestách bez diaľnic, celkový čas a vstupné, porovnanie a výber na deň
- **Prihlášky**: verejný formulár, ručné pridanie, platby, export do Excelu
- **Ubytovanie**: ubytovne a izby, prideľovanie ľudí do izieb
- **Úlohy**: kto čo robí a dokedy
- **QR kódy**: osobný QR kód pre každého účastníka, pripravený na tlač

**Pre účastníkov**
- `#/prihlaska`: prihláška na zraz
- `#/u/<kód>`: osobná stránka z QR kódu („Ahoj Jožko!“) s izbou, darčekovou taškou, platbou, programom a mapou trás

## Technika (všetko zadarmo)

- React + TypeScript + Vite, hosting na GitHub Pages
- Supabase: databáza Postgres, prihlasovanie, prístupové práva (Row Level Security)
- Leaflet + OpenStreetMap, trasy cez OpenRouteService

Nastavenie krok za krokom: [docs/NASTAVENIE.md](docs/NASTAVENIE.md)

## Štruktúra

```
src/pages/org/      obrazovky organizátorov
src/pages/public/   úvod, prihláška, stránka účastníka
src/components/     mapa, formuláre, QR
supabase/migrations databáza a prístupové práva
supabase/functions  výpočet trasy (Edge Function)
```
