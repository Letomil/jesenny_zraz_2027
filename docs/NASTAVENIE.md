# Nastavenie krok za krokom (všetko zadarmo)

Celé to zaberie asi 20 minút. Potrebuješ účet na GitHube (už máš) a založíš si účet na Supabase a OpenRouteService.

## 1. Supabase: databáza a prihlasovanie

1. Choď na <https://supabase.com> → **Start your project** → prihlás sa cez **GitHub**.
2. **New project**:
   - Name: `jesenny-zraz-2027`
   - Database password: vygeneruj si ho a ulož (nebudeme ho bežne potrebovať)
   - Region: **Central EU (Frankfurt)**
   - Plan: **Free**
3. Po vytvorení otvor **SQL Editor** → **New query**. Vlož celý obsah súboru
   [`supabase/migrations/0001_zaklad.sql`](../supabase/migrations/0001_zaklad.sql) a stlač **Run**.
   Potom rovnako spusti [`0002_varianty_okruhov.sql`](../supabase/migrations/0002_varianty_okruhov.sql).
4. V tom istom SQL editore pridaj seba ako prvého správcu (zmeň e-mail a meno):
   ```sql
   insert into organizers (email, name, is_admin) values ('tvoj@email.sk', 'Tvoje Meno', true);
   ```
   Ostatných organizátorov potom pridáš priamo na stránke v **Nastaveniach**.
5. **Authentication → URL Configuration**:
   - Site URL: `https://letomil.github.io/jesenny_zraz_2027/`
   - Redirect URLs: pridaj `https://letomil.github.io/jesenny_zraz_2027/**` a `http://localhost:5173/**`
6. **Authentication → Emails → Magic Link**: vymeň text e-mailu, aby obsahoval aj kód (hodí sa, keď e-mail
   čítaš v mobile a prihlasuješ sa na počítači):
   ```html
   <h2>Prihlásenie – Jesenný zraz 2027</h2>
   <p><a href="{{ .ConfirmationURL }}">Klikni sem a prihlás sa</a></p>
   <p>alebo zadaj kód: <b>{{ .Token }}</b></p>
   ```
   Predmet: `Prihlásenie – Jesenný zraz 2027`
7. *(Odporúčané)* **Authentication → Hooks → Before User Created** → typ *Postgres* →
   funkcia `public.hook_before_user_created`. Potom si účet môže založiť len e-mail zo zoznamu organizátorov.
   (Aj bez toho cudzí človek nič neuvidí, len by mal prázdny účet.)
8. **Project Settings → API Keys**: skopíruj si
   - **Project URL** (`https://xxxx.supabase.co`)
   - **Publishable key** (`sb_publishable_...`), prípadne starší **anon public** kľúč.

   Obe hodnoty sú verejné. **Secret / service_role** kľúč nikdy nikam nedávaj.

## 2. GitHub: napojiť stránku na databázu

Na <https://github.com/Letomil/jesenny_zraz_2027> → **Settings → Secrets and variables → Actions → záložka Variables** → **New repository variable**:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL zo Supabase |
| `VITE_SUPABASE_KEY` | Publishable (anon) key |

Potom **Actions → Nasadenie na GitHub Pages → Run workflow**. O minútu-dve beží stránka na
<https://letomil.github.io/jesenny_zraz_2027/>.

## 3. Trasy po cestách (OpenRouteService)

Bez tohto kroku sa trasy počítajú vzdušnou čiarou. S ním sa rátajú po cestách a bez diaľnic.

1. Zaregistruj sa na <https://openrouteservice.org/dev/#/signup> (zadarmo). Ak sa registračná stránka zobrazí prázdna,
   prihlás sa cez **GitHub**. Potom **Dashboard → Request a token** (Standard).
2. V Supabase: **Edge Functions → Secrets** → pridaj `ORS_API_KEY` = tvoj token.
3. **Edge Functions → Deploy a new function → Via Editor**, názov `route`, vlož obsah súboru
   [`supabase/functions/route/index.ts`](../supabase/functions/route/index.ts) → **Deploy**.
4. V detaile funkcie **Settings** vypni **Verify JWT** (funkcia si overuje organizátora sama) a ulož.

## 4. Atrakcie a varianty okruhov (aktualizácia databázy)

Databáza vytvorená len z `0001_zaklad.sql` potrebuje ešte tento krok. Bez neho nejde uložiť atrakciu, variant ani nastavenia.

1. Otvor súbor [`0002_varianty_okruhov.sql`](../supabase/migrations/0002_varianty_okruhov.sql) a skopíruj celý jeho obsah
   (na GitHube ikona **Copy raw file** vpravo nad textom).
2. Prihlás sa na <https://supabase.com/dashboard> a klikni na projekt `jesenny-zraz-2027`.
3. V ľavom menu klikni na **SQL Editor**. Je to stránka s veľkým prázdnym poľom, do ktorého sa píšu príkazy pre databázu.
   Ak v poli už niečo je, klikni na **+** a **New query**.
4. Klikni do poľa, vlož text (Ctrl+V) a stlač zelené **Run** (alebo Ctrl+Enter).
5. Dole sa má objaviť **Success. No rows returned**. Ak je tam červená chyba, nič sa nezmenilo; skopíruj ju a pošli ďalej.

Skript nič nemaže a dá sa spustiť aj opakovane. Doterajšie trasy ostanú, len sa skryjú pred účastníkmi, kým ich niekto
nevyberie na konkrétny deň. Potom na stránke:

- V **Nastaveniach** zadaj bod základne na mape a skontroluj limit dňa (predvolene 7 hodín).
- V **Harmonograme** musia byť pridané dni zrazu, na ne sa vyberajú víťazné okruhy.

## 5. Lokálny vývoj (nepovinné)

```powershell
npm install
copy .env.example .env.local   # a doplň hodnoty z kroku 1.8
npm run dev
```

## Dobré vedieť

- **Uspávanie:** bezplatný Supabase projekt sa uspí po 7 dňoch bez aktivity. Workflow `keep-alive` ho
  2× týždenne zobudí. Keby sa aj tak uspal, v Supabase klikni **Restore project**.
- **E-maily:** Supabase pošle zadarmo len pár e-mailov za hodinu. Na prihlasovanie organizátorov to stačí.
  Účastníkom posielame odkazy alebo QR kódy inak (tlač, vlastný e-mail).
- **Odkaz účastníka je tajný:** kto má jeho QR kód, vidí jeho izbu a program. Nevidí telefón ani e-mail
  ostatných ľudí.
- **Záloha:** v **Prihláškach** je export do Excelu. V Supabase je aj **Database → Backups**.
