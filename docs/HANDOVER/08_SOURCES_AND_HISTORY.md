# 08. Карта джерел та історія розробки

## 1. Пакет передачі `EarTraining_Claude_Handover/` (6.12.2026)

| Файл/папка | Що це | Статус |
|---|---|---|
| `00_READ_FIRST.md` | Консолідований контекст ChatGPT | **Найвищий пріоритет** |
| `MANIFEST.json` | SHA-256 72 файлів | Звірено, розбіжностей немає |
| `history/EarTraining_Stage04_2-4_Pilot.zip` | Пакет першого пілота: SCENARIO, CODEX, 8 webp-деталей | Реалізовано, прийнято. Історичний документ |
| `history/EarTraining_Stage04_Pilots_v0.9.zip` | Ранній варіант пакета п'яти пілотів (без SVG і OUTRO) | Замінено v1 |
| `history/EarTraining_Stage04_Pilots_v1.zip` | 63 файли: SCENARIO, EXERCISES, AUDIO_EVENTS, STORY/OUTRO_TIMELINE, HELP, SCORING, ACCEPTANCE, ART_DIRECTION, scene-source.svg, FIXTURES, SOURCES | Музичні дані актуальні (у `src/pilots-v1/data/`). Художнє виконання відхилено. Побайтово = `verification/stage045-046/package-v1/` |
| `history/EarTraining_Stage04_Repair_v2.zip` | SHARED (S01–S06), ART_SYSTEM, QA, PROJECT_REGISTER, REPAIR/SCORING/DIRECTOR по уроках, PREVIEW.html, 10 frame SVG | Педагогіка та QA після звірки — так. PREVIEW і SVG — **ні**. CODEX.md не виконувати |
| `history/Explore_Preproduction_v0.1.zip` | DECISIONS, GAMES, PRACTICE, GAME_DATA | Чернетка (частина рішень погоджена 5.12) |
| `history/Вставленный текст(20261204-075607).txt` | Master Project Brief від 4.12 | Історія. Частково застарів |
| `history/Вставленный Markdown(5).md` | Лог Codex Stage 04.1 (семплер) | Історія |
| `history/Вставленный Markdown(6).md` | Лог Codex Stage 04.5/04.6, обірваний лімітом | Історія. Фінальний звіт лежить у `docs/stage045-046-final-report.md` |
| `history/Full_analysis(1)(1).md` | Аналіз трьох беззвучних відео Stage 03 | Історія |
| `references/` (36 JPG + README) | Ранні атмосферні дослідження | Атмосфера так, зміст ні (див. 02 §6) |
| `review/` (10 PNG, 11 аркушів, 3 overview + README) | Докази невдалої реалізації 5–6.12 | Не референси дизайну |

Архіви розпаковано лише для читання в тимчасову теку поза репозиторієм. У репозиторій нічого з них не копіювалося.

## 2. Локальні документи

- `README.md`: опис функцій і етапів до Stage 04.1. Порт 4193 у ньому застарів, останній сервер був на 4212.
- `HOMEPAGE.md`, `INTEGRATION.md`, `LESSON-2.md`: листопадові документи (головна, інтеграція v1, урок 2). Історичні.
- `docs/stage03-course-plan.json`: план 60 уроків.
- `docs/stage041-audio.json`: звіт про семплер.
- `docs/stage042-044-pilot.json`, `stage0441-pilot-polish.json`, `stage0442-learning-ux.json`: перший пілот і його приймання.
- `docs/stage045-046-final-report.md`, `stage045-046-pilots.json`, `stage045-046-screenshots.md`: п'ять пілотів.
- `docs/stage045-course-audit.md`: аудит 60 уроків.
- `docs/stage045-music-sources.md`: джерела нот.
- `docs/stage045-package-import.json`: імпорт пакета v1.
- `verification/stage045-046/RESUME.json` (читати першим для відновлення), `changed-files.json`, initial/final patch, tar.gz і hashes, `browser-final.json`, `screenshots/` (129).

## 3. Хронологія

| Дата | Коміт / етап | Подія |
|---|---|---|
| 05.2026 | `4681a58`…`71ed3fd` | Стара версія (22 теми, 7 мініігор). Задеплоєна на Vercel. Остання версія на GitHub |
| 06.11 | `7bc91e2` | Стабільний фундамент v1 (React/Vite). Стара версія переїхала в `legacy/pre-v1` |
| 01.12 | `9b61efa` | Затверджено уроки 1–2 і динамічну головну |
| 01.12 | `24025fd` | 42 уроки та спільне ядро |
| 01.12 | `36dfba8` | 60 уроків, вільна практика, лабораторія |
| 01.12 | `60b9943` | Атлас понять і локальний наставник |
| 01.12 | `eabd3b8` | Профіль, персоналізація, події |
| 01.12 | `ded9c70` | Experience Redesign: **відхилено** |
| 02.12 | `7778836` | Лавандові острови: атмосферу прийнято, казковість — ні |
| 02.12 | `231389d` | Маршрут курсу й мистецтво уроку 1 |
| 04.12 | `4283fd1` | Stage 03, шість історій: **не затверджено** |
| 04.12 | `7a9343c` (HEAD) | Stage 04.1: семплер Yamaha/VCSL, Audio Lab |
| 04–05.12 | незакомічено | Stage 04.2–04.4.2: перший пілот **прийнято** |
| 05.12 | незакомічено | Stage 04.5/04.6: п'ять пілотів за v1, аудит 60. Авторка **не прийняла** п'ять пілотів |
| 05–06.12 | — | Repair v2 (художньо відхилено), Explore v0.1, пакет передачі Claude |
| 06.12 | — | Claude: аудит і цей реєстр |

## 4. Застарілі концепції [ЗАСТАРІЛО]

- Playground як назва та окремий напрям. Music як окрема постійна вкладка. Шість блоків Music за курсами.
- Віртуальна викладачка біля дошки. Голосовий супровід. Вибір між «простим» і «професійним» поясненням щоразу.
- Синтезований звук як основний (замінено Yamaha). Старий service worker вимкнено.
- Явне підтвердження після вибору категорії (v1).
- Stage 03 як система для масштабування. Орбіти в тоніці.
- Фестиваль як набір вправ, «Зимова симфонія» з Чайковським.
- Плани Stage 3A–3G і Stage 4–10 з Master Brief у їхньому старому порядку.
- Казкові острови з квітами, порталами й сяйвом. Шостий острів як копія першого.
