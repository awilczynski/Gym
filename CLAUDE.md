# CLAUDE.md — Dziennik Treningowy (PWA)

Instrukcje dla Claude pracującego z tym repo. Rozmawiaj z użytkownikiem **po polsku**.
Nie dawaj mu porad, jak mógł lepiej sformułować prośbę.

## Czym jest projekt

Osobisty dziennik treningowy jako PWA: czysty HTML/CSS/JS, **bez frameworka, bez
bundlera, bez backendu, bez zależności npm**. Dane żyją tylko w `localStorage`
na telefonie użytkownika (+ eksport/import JSON jako backup). Użytkownik używa
aplikacji na siłowni z telefonu, zainstalowanej z GitHub Pages.

- Repo: `awilczynski/gym`, **branch roboczy i domyślny: `claude/training-diary-pwa-rvkp8e`**.
  Pracuj i pushuj bezpośrednio na ten branch (nie twórz PR, chyba że użytkownik poprosi).
- Deploy: `.github/workflows/deploy-pages.yml` publikuje root repo na GitHub Pages
  przy każdym pushu na ten branch (lub `main`).

> ⚠ `README.md` i `PLAN.md` są **nieaktualne** (opisują stary plan 12 tyg./5 sesji PPL).
> Źródłem prawdy o planie jest **`app.js`** (`PLAN`, `S4A`, `S4B`, `EX_META`).
> Nie traktuj README/PLAN jako specyfikacji; aktualizuj je tylko na prośbę.

## Pliki

| Plik | Rola |
|------|------|
| `app.js` | **Cała aplikacja** (~2300 linii): plan, stan, storage, migracje, render widoków, wykres, eksport/import, timer przerwy |
| `index.html` | Szkielet: nagłówek (eksport ⬇︎ / import ⬆︎), pasek timera, `#app`, dolna nawigacja (Start / Trening / Progresja) |
| `style.css` | Dark mode, mobile-first, duże targety dotykowe |
| `sw.js` | Service worker: stale-while-revalidate, lista `ASSETS`, `CACHE_VERSION` |
| `manifest.json` | Manifest PWA |
| `tools/test_logic.js` | Testy logiki (vm + atrapa DOM) |
| `tools/smoke_render.js` | Smoke-test renderu wszystkich widoków (Start, każda sesja × każdy tydzień, Progresja) |
| `tools/make_icons.py`, `tools/preview_body.py` | Generator ikon / podgląd grafiki mięśni (czysty Python) |

## Aktualny plan (stan na v22)

- Cykl **HIT (Yates/Mentzer) 6w**: `ACTIVE_CYCLE_ID = 'hit_2026_11'`, start `2026-11-09`,
  `TOTAL_WEEKS = 6`, 4 dni/tydz. (pon S1 · wt S2 · czw S3 · sob S4), 1 seria robocza.
- Sesje w `PLAN`: `hit_s1` (barki+triceps), `hit_s2` (plecy+tył barków), `hit_s3`,
  `hit_s4` — S4 jest zmienna: `S4A` w tygodniach nieparzystych, `S4B` w parzystych (`s4IsA`).
- Ćwiczenie: `{ id, name, type, sets, reps, rest(s), star?, warning?, optional?, cues?, sub? }`.
  Typy: `Z` złożone, `I` izolacja, `N` nogi wysokiego ciśnienia (suwnica/hack — zawsze RIR 1–2),
  `F` funkcjonalne (bez rozgrzewki, RIR 3+, mogą mieć zamiennik `sub`).
  RIR wylicza `rirFor(type, week)`. ⭐ `star` = główne ćwiczenie (tylko oznaczenie wizualne).
- Opisy techniki i mięśnie do grafiki: `EX_META` (klucz = id ćwiczenia).
- Tryb „skrócony” sesji został **usunięty w v22**. Pozostałe pola `hitMode`/`sessModes`
  w ustawieniach to martwe resztki zostawione dla zgodności importu — nie przywracaj ich użycia.

## Dane użytkownika — zasady bezpieczeństwa

Na telefonie są prawdziwe dane treningowe. **Nie wolno ich zgubić.**

- Klucze `localStorage`: `workout-log-v1`, `workout-settings-v1`, `workout-completed-v1`,
  `workout-extras-v1`, `workout-archive-v1`. Nie zmieniaj nazw kluczy.
- Log: `log[sessionId][week][exerciseId] = { sets: [{weight, reps, ...}], note }`.
  **Zmiana `id` ćwiczenia lub sesji osieraca zapisane wpisy** — jeśli musisz, dodaj migrację
  (wzór: `migrateMovedExercises`).
- Nowy cykl = nowy `ACTIVE_CYCLE_ID`. `migrateToActiveCycle()` przy starcie archiwizuje
  stary log do `workout-archive-v1` (niedestrukcyjnie) i zaczyna puste magazyny.
  Dodaj nazwę starego cyklu w `cycleDisplayName`.
- Podpowiedzi „ostatni ciężar” między cyklami działają po **nazwie** ćwiczenia
  (`lastWeightByName`, `KNOWN_NAMES`) — zachowuj nazwy, gdy to to samo ćwiczenie.
- Eksport/import (`exportData`/`importData`) musi obejmować każdy nowy klucz storage.

## Sposób pracy z użytkownikiem

- **Zmiany w planie treningowym** (ćwiczenia, serie, powtórzenia, przerwy, kolejność):
  najpierw pokaż podgląd/diff w czytelnej formie (tabela przed → po) i **czekaj na
  potwierdzenie**. Dopiero potem implementuj.
- Proste, jednoznaczne polecenia UI/funkcji (np. „usuń opcję X”) — po prostu zrób.
- Domyślnie podmieniaj plan w miejscu, nie twórz równoległych wersji, chyba że użytkownik
  zaczyna nowy cykl.
- Użytkownik pracuje i z komputera, i z telefonu — odpowiedzi krótkie, konkretne.

## Checklista każdej zmiany (obowiązkowa)

1. **Podbij wersję w obu plikach naraz** (ta sama wartość, np. `v22` → `v23`):
   - `app.js`: `const APP_VERSION = 'vN';`
   - `sw.js`: `const CACHE_VERSION = 'vN';`
   Bez tego telefon serwuje starą wersję z cache.
2. Nowy plik statyczny potrzebny offline → dopisz go do `ASSETS` w `sw.js`.
3. Walidacja (wszystko musi przejść):
   ```bash
   node --check app.js && node --check sw.js
   node tools/test_logic.js      # oczekiwane: N passed, 0 failed
   node tools/smoke_render.js    # oczekiwane: ✓ render OK
   ```
   Przy nowych funkcjach/strukturach planu rozszerz `tools/test_logic.js`
   (np. test sprawdza liczbę sesji i unikalność id ćwiczeń).
4. Commit z jasnym opisem (po angielsku, z wersją w tytule, np. `… (v23)`) i zakończony:
   ```
   Co-Authored-By: Claude <noreply@anthropic.com>
   ```
   (jeśli środowisko podaje własne linie atrybucji — użyj ich).
5. Push: `git push -u origin claude/training-diary-pwa-rvkp8e`.
   W płytkim klonie najpierw `git fetch origin claude/training-diary-pwa-rvkp8e`.
6. Sprawdź deploy:
   ```bash
   gh run list -R awilczynski/gym --limit 1 --json headSha,status,conclusion
   ```
   Czekaj na `completed success` dla swojego commita. Strona `*.github.io` może być
   niedostępna z sandboxa — status workflow wystarcza.
7. Zgłoś użytkownikowi: co się zmieniło, wersję, wynik testów, status deployu.
   Przypomnij, że na telefonie nowa wersja wchodzi po 1–2 ponownych otwarciach aplikacji.

## Konwencje kodu

- Vanilla JS, `'use strict'`, funkcje globalne, brak modułów i bibliotek zewnętrznych
  (aplikacja musi działać offline). Nie dodawaj zależności ani kroku budowania.
- UI budowany przez `document.createElement` + `render()` przerysowuje cały widok
  według `state.view` (`'start' | 'session' | 'progress'`).
- Treści dla użytkownika po polsku. Tekst wstawiany przez `innerHTML` zawsze przez `escapeHtml`.
- Zapis: `saveSettings`, `saveLog`, `scheduleSave` (debounce), `saveCompleted`, `saveExtras`.
- Style: używaj istniejących klas (`mini-btn`, `mode-on`, `block-section`, `cycle-panel` …)
  i zmiennych CSS z `style.css`.
