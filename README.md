# Інфляція США і ставка ФРС · US inflation monitor

Інтерактивний звіт українською та англійською: Core CPI, Core PCE і ставка ФРС за 20 років, спред між ними, склад кошиків, особиста інфляція, лаг житла. Оновлюється 2-го числа щомісяця через GitHub Actions, без ключів і без комп’ютера.

An interactive report in Ukrainian and English: core CPI, core PCE and the Fed rate over 20 years. GitHub Actions refreshes it on the 2nd of each month; no API keys needed.

## Запуск

1. Створіть публічний репозиторій і завантажте сюди всі файли, разом із текою `.github`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. **Actions → Update data and publish → Run workflow.** Перший запуск оновить дані й опублікує сторінку.

Якщо крок «Commit new data» впаде з помилкою доступу: Settings → Actions → General → Workflow permissions → Read and write permissions.

Локально: `python -m http.server`, потім відкрийте `http://localhost:8000`. Оновити дані вручну: `python scripts/update.py`.

## Що де лежить

| Шлях | Що це |
|---|---|
| `index.html` | сторінка й тексти двома мовами |
| `assets/calc.js` | усі розрахунки |
| `assets/app.js` | графіки та керування |
| `data/` | дані, які оновлює скрипт |
| `scripts/update.py` | завантаження з першоджерел |

Якщо джерело не відповіло, його старі дані лишаються, а в журналі Actions з’являється попередження. Якщо джерело втратило вже відомі значення, скрипт нічого не записує.

## Джерела та умови

- CPI, ваги кошика і профілі витрат (`data/profiles.csv`, Consumer Expenditure Surveys 2025): U.S. Bureau of Labor Statistics. Суспільне надбання. BLS.gov cannot vouch for the data or analyses derived from these data after the data have been retrieved from BLS.gov.
- PCE: U.S. Bureau of Economic Analysis. Суспільне надбання.
- EFFR і цільовий діапазон: © Federal Reserve Bank of New York. Content from the New York Fed subject to the Terms of Use at newyorkfed.org. Місячні середні пораховано тут.
- Ціни на будинки: FHFA House Price Index®. This product uses FHFA data but is neither endorsed nor certified by FHFA.
- Графіки: [D3](https://d3js.org), ліцензія ISC, див. `assets/d3-LICENSE.txt`.

Дані FRED і Case-Shiller тут навмисно не використовуються: їхні умови обмежують зберігання та перепублікацію.

Жодна з названих установ не схвалювала цей проєкт. Це аналітика, а не інвестиційна порада.
