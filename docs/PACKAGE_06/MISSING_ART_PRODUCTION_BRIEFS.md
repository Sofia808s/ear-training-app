# Виробничі ТЗ на відсутні художні ресурси R1–R20

PACKAGE 06 · 11.12.2026. Повний реєстр шарів із розмірами, хешами й залежностями лежить у `R1_R20_ASSET_AUDIT.csv` і `.json` (генерує `tools/art/asset-audit.py`).

Джерела: `EarTraining_V5_FINAL/V4_BASE/art/02_ASSET_REGISTER.md`, `01_ART_DIRECTION.md`, `docs/HANDOVER/19_ART_ASSET_SPECS.md`. Новий стиль тут не вигадано: промпти нижче лише деталізують чинні.

## 0. Підсумок аудиту

Тека для готових файлів `EarTraining_ART_ALIGNMENT/08_PRODUCTION_ASSETS/` не існує. У репозиторії немає жодного файлу з назвою `R<n>-…`.

Жоден ресурс R1–R20 не має статусу **approved-integrated**. Аудит охоплює 30 ресурсів (R10 і R19 розгорнуто на a–e та 1–7) і 118 шарів.

| Статус | Шарів | Що це |
|---|---:|---|
| missing-raster | 101 | растра немає |
| needs-adaptation | 8 | тимчасові кропи концептів авторки: R1, R5, R11–R16 |
| placeholder | 7 | працює векторна заміна в коді: R6 (метроном), R8 (зошит), R20 (зірка) |
| vector-eligible | 2 | R9, олівець-курсор |

Застосунок функціонально не залежить від жодного растра: усі сцени мають кодову заміну. Тому **P0 немає**. Відсутність ресурсів P1 означає, що художнє приймання неможливе, а не що механіка зламана.

Шари `glow` для R11–R16 необов'язкові за контрактом. Шар `bells` для R19-4 потрібен лише там, де це можливо.

### Що потрібно для найближчого рекламного відео

| Пріоритет | Ресурс | Чому |
|---|---|---|
| 1 | R11–R16 (шар `island`) | мапа курсів — перший кадр продукту; зараз там кропи 640×480 без альфи |
| 2 | R1 + R6 | урок «Пульс»: кімната й метроном з окремим маятником, який рухає код |
| 3 | R5 + R8 (+ R9) | урок «Диктант»: вечірній стіл, зошит, у якому програма пише ноти |
| 4 | R10a, R10e | мобільні кадри пульсу й диктанту, якщо у відео є телефон |

Решту можна виготовити пізніше без втрати функцій: R2–R4, R7, R10b–d, R17, R18, R20 і весь R19.

Готовність до рекламного preview не дорівнює готовності до публічного релізу. Для релізу потрібні всі P1, підтвердження прав (§6) і художнє приймання авторкою.

## 1. Набори

Виготовляти так:

- **Набір А «Кімнати»:** R1–R5 і R10a–e. Одна сесія генерації, одна камера (рівень очей сидячої людини), однаковий масштаб стільниці. Кожна мобільна версія — окрема вертикальна композиція, не кроп.
- **Набір Б «Предмети на прозорому тлі»:** R6, R7, R8, R9, R17, R18, R20. Однакове світло зліва-згори, тінь окремим файлом.
- **Набір В «Шість куточків курсів»:** R11–R16. Обов'язково **одним набором**: одна камера 3/4 згори, один масштаб постаменту, одне світло.
- **Набір Г «Вечори фестивалю»:** R19-1…7. **Не виготовляти до художнього погодження авторкою** (контракт 12.4). Нижче лише ТЗ.

Окремі рухомі шари мають:

- R1 `light`; R2 `arch-sky`, `plant`; R3 `sunset`; R5 `lamp-glow`;
- R6 `pendulum`; R7 `lid`; R8 `ribbon`; R18 `tines`; R20 `shine`;
- R19 `sky`, `snow`, `windows-glow`, `bells`.

Прозоре тло потрібне для всіх предметів набору Б, для R11–R16 і для всіх шарів кімнат, крім базового (`wall`, `wall-window`).

## 2. Спільний блок для кожного промпту

Додавати дослівно наприкінці кожного промпту:

> Light, adult, elegant music app. High-quality semi-realistic 3D editorial render, natural materials (lacquer, paper, brass, glass, fabric; wood only in objects), soft volumetric side light, depth, contact shadows, gentle background defocus. Palette: lavender #F7F2FF, #E9D9FF, #B08AF7, #8950DB, ivory #FCFAF7, ink #24163B. Not a cartoon, not a vector presentation, not a children's toy. No people, no text, no letters, no digits, no musical notes or notation symbols, no logos, no brands, no buttons or UI, no crystals, no portals, no waterfalls, no excess flowers, no dark panels. Empty staff lines only if explicitly requested. sRGB.

Українською, для авторки: світлий дорослий застосунок, напівреалістичний 3D editorial render. Без людей, тексту, нот, логотипів, кнопок, кристалів і порталів.

**Назва файлу:** `R<id>-<коротка-назва>-<шар>.png`, наприклад `R6-metronome-pendulum.png`.

**Шари кімнати:** окремі файли того самого розміру, з предметом на тому самому місці.

**Супровідний JSON на кожен предмет:**

```json
{"id":"R6","layer":"pendulum","size":[1200,1600],"anchor":[600,1180],"pivot":[600,1180],"bounds":[470,180,730,1200],"source":"ChatGPT image / author","license":"author-owned","sha256":"…"}
```

`sha256` я обчислю сама під час приймання.

## 3. Набір А — кімнати (desktop 3344×1882)

Для кожної кімнати потрібна **висота краю стільниці в пікселях від верху**: за нею програма ставить кадр.

Важливе тримати в центральних 70 % ширини. Тиха зона має бути однорідною, бо на неї програма кладе нотний аркуш.

### R1 — Пульс (урок 1.2)

- **Шари:** `wall` (база), `light` (смуги ранкового світла з альфою), `desk`.
- **Функція:** спокійний ранковий простір, у якому програма ставить метроном R6 і анімує маятник синхронно зі звуком.
- **Композиція:** вікно ліворуч, світла перламутрова стільниця на 68 % висоти, права стіна вільна. Тиха зона — центральна стіна, 40 % ширини.
- **Не малювати:** метроном (він окремий, R6), ноти, годинник.
- **Приймання:** край стола рівний, теплі смуги на стіні в окремому шарі, метронома немає.

**Промпт:**

> Morning music study room at seated eye level, wide 16:9 frame 3344×1882. Large window on the left with soft warm morning light falling as gentle stripes across a pale lavender wall. A light pearl-white desk surface occupying the bottom third, its front edge perfectly horizontal at 68% of the frame height. A low shelf on the right with two closed books and a small brass object, no metronome anywhere. The central 40% of the wall is calm, even and empty. Render three aligned layers: (1) wall with window and shelf, (2) light stripes only on transparent background, (3) desk only on transparent background. + shared block

### R2 — Терції (урок 2.4)

- **Шари:** `wall`, `arch-sky` (альфа), `plant` (альфа).
- **Функція:** ліва половина приймає нотний аркуш із дужкою терції.
- **Композиція:** висока арка праворуч, за нею холодне блакитне небо. Ліворуч матова ivory стіна. Низька полиця або пюпітр без паперу, край стола на 64–68 %.
- **Не малювати:** папір, клавіатуру, ноти.
- **Приймання:** ліва половина рівна й світла, небо в окремому шарі.

**Промпт:**

> Bright calm room, 3344×1882. A tall arched opening on the right half showing cool clear blue daylight sky; the left half is a smooth matte ivory wall, perfectly calm and empty. A low light-wood music stand without any paper near the arch, a small green plant in a ceramic pot beside it. Cool daylight entering from the right. Table or shelf edge at 66% of frame height. Separate aligned layers: wall, arch-sky (sky only, transparent elsewhere), plant (transparent). + shared block

### R3 — Тоніка (урок 3.1)

- **Шари:** `wall`, `sunset` (альфа), `piano` (або R7 окремо).
- **Функція:** відчуття «дому». Програма теплішає шар заходу в момент повернення до тоніки.
- **Композиція:** велике аркове вікно центр-праворуч, кораловий захід. Біля вікна закрите лаковане темно-лілове піаніно без клавіш. Ліва третина й верх тихі.
- **Не малювати:** клавіатуру, ноти, ноти на пюпітрі.
- **Приймання:** небо в окремому шарі, піаніно не перекриває тиху зону.

**Промпт:**

> Evening room with a large arched window center-right showing a soft coral sunset; warm coral light from the center. Next to the window an upright piano in deep violet lacquer with brass details, lid closed, no visible keys. The left third and the upper area are a calm warm-ivory wall. Floor and wall only, no clutter. 3344×1882, aligned layers: wall, sunset (sky only), piano (transparent). + shared block

### R4 — Обернення (урок 4.4)

- **Шари:** `wall`, `frames` (альфа), `shelf` (альфа).
- **Функція:** у центральну порожню раму програма ставить нотний стан і дужки м.3/в.3/ч.4.
- **Композиція:** камерна світла галерея. 2–3 порожні рами, центральна близько 46 % × 40 % кадру з рівним світлим полем. Нижче латунна полиця з кількома латунними предметами. Тепле світло зверху-ліворуч.
- **Не малювати:** зображень у рамах, нот, підписів.
- **Приймання:** поле центральної рами однорідне, рами в окремому шарі.

**Промпт:**

> Intimate light gallery wall, 3344×1882. Two or three empty picture frames in thin brushed brass; the central frame about 46% of the width and 40% of the height, its inner field an even, light, unmarked surface. Below it a slim brass shelf with three small brass objects (a bell, a small bowl, a candle holder). Warm golden light from top-left. Aligned layers: wall, frames (transparent), shelf (transparent). + shared block

### R5 — Диктант (урок 5.6)

- **Шари:** `wall-window` (база), `lamp-glow` (альфа), `desk`.
- **Функція:** нічний робочий стіл. Зошит R8 лежить окремо, програма пише в ньому ноти.
- **Композиція:** вечір, індигове вікно вдалині, настільна лампа з латунним абажуром. Поверхня стола займає 62–75 % висоти, тепла пляма світла на столі.
- **Не малювати:** зошит, олівець, піаніно, ноти.
- **Приймання:** пляма лампи в окремому шарі, стіл вільний.

**Промпт:**

> Quiet evening study desk, 3344×1882. Far window with deep indigo evening sky, a desk lamp with a brass shade on the right casting a warm pool of light on the desk. The desk surface fills the band from 62% to 75% of the height and is completely empty: no notebook, no pencil, no piano. Aligned layers: wall-window, lamp-glow (light only, transparent), desk (transparent). + shared block

### R10a–e — мобільні версії R1–R5 (1290×2796)

- **Шари:** ті самі, що в desktop-версії.
- **Композиція:** нова вертикальна, не обрізка. Головний предмет або робоча поверхня в нижній третині, верхні 30 % — тиха зона для тексту.
- **Порядок:** R10a — пульс, R10b — терції, R10c — тоніка, R10d — обернення, R10e — диктант.

**Промпт:** desktop-промпт тієї самої кімнати, на початку якого додано:

> Vertical phone composition 1290×2796, recomposed (not a crop): the working surface in the lower third, a calm empty upper 30% for text.

## 4. Набір Б — предмети з прозорим тлом

| ID | Розмір | Шари | Anchor / pivot | Де |
|---|---|---|---|---|
| R6 Метроном | 1200×1600 | `body` без маятника, `pendulum`, `shadow` | pivot маятника — низ по центру; у JSON піксельна точка осі | 1.2, уроки пульсу |
| R7 Корпус піаніно | 2400×1400 | `body`, `lid`, `shadow` | шарнір кришки — задній край; прямокутна зона клавіш порожня | 3.1, 4.4, Explore → Піаніно |
| R8 Зошит | 2400×1600 | `cover`, `pages`, `ribbon` | лівий верхній кут сторінок; шов не перетинає майбутній нотний стан | 5.6, Мелодична майстерня |
| R9 Олівець | 1000×240 | `pencil`, `shadow` | anchor — кінчик грифеля праворуч | 5.6 (зараз векторний, достатньо) |
| R17 Навушники | 1200×1000 | `body`, `shadow` | низ по центру | підсумок, профіль |
| R18 Камертон | 800×1200 | `body`, `tines`, `shadow` | pivot ніжок — основа вилки | Explore → Тренажер |
| R20 Зірка | 1200×1200 | `body`, `shine` | центр | фінал фестивалю, профіль |

Для всіх: м'які краї альфи без ореолу, тінь не обрізана, предмет у межах 0.06–0.94.

**Промпти:**

- **R6:**

  > Walnut mechanical metronome, 3/4 view from the left and slightly above, brass scale plate with fine engraved ticks but no digits, a thin lavender ribbon. Pendulum rendered as a separate layer, perfectly vertical, pivot at its bottom center; body layer without the pendulum; soft contact shadow as a third layer. Transparent background, 1200×1600. + shared block

- **R7:**

  > Upright piano in deep violet lacquer with brass details, front view with a slight 10° angle. The keyboard area is an empty clean rectangular recess (keys are drawn by the app). Lid as a separate layer hinged at its back edge; separate soft shadow. Transparent background, 2400×1400. + shared block

- **R8:**

  > Open spiral notebook seen from above at 10–15°, milky paper with fine texture, completely blank pages (no lines, no title), lavender cover, a thin satin ribbon as a separate layer. The center spiral must not cross the area where a staff will be placed (keep the binding at the very center). Transparent background, 2400×1600, layers cover, pages, ribbon. + shared block

- **R9:**

  > Realistic lavender pencil with a brass ferrule, horizontal, sharp tip pointing right, separate soft shadow. Transparent background, 1000×240. + shared block

- **R17:**

  > Over-ear headphones in cream leather with brass details, 3/4 view, no brand marks, separate soft shadow. Transparent background, 1200×1000. + shared block

- **R18:**

  > Brushed brass-and-silver tuning fork standing on a small wooden base, 3/4 view, both tines visible. Tines as a separate layer (pivot at the fork stem) so the app can animate a tiny vibration; separate shadow. Transparent background, 800×1200. + shared block

- **R20:**

  > Volumetric eight-pointed hanging star in matte brass with a fine geometric ornament, no letters, warm soft highlight. Body layer plus a separate shine layer (a single soft glint). Transparent background, 1200×1200. + shared block

**Критерії приймання набору Б:**

- альфа чиста, без білого ореолу;
- немає тексту, цифр і брендів;
- рухомий шар точно лягає на корпус у позиції спокою;
- pivot у JSON збігається з віссю на зображенні;
- скриншот справжньої інтеграції в сцені з кодовою нотацією.

## 5. Набір В — шість куточків курсів (1380×1200, прозоре тло)

- **Шари:** `island`, `shadow`, необов'язково `glow` (світіння кольору курсу).
- **Композиція:** однакова камера 3/4 згори, постамент не вищий за 18 % висоти, предмет у центральних 80 %, нижні 12 % під тінь.
- **Не малювати:** моря, островів, водоспадів, порталів, літер і нот на предметах. Назви курсів робить код.

| ID | Предмет | Колір основи |
|---|---|---|
| R11 | навушники ivory і метроном на розкритій чистій книзі | кремово-лавандова, ранок |
| R12 | скрипка зі смичком і камертон | блакитно-бірюзова, день |
| R13 | акустична гітара й аркова рамка з абстрактним теплим заходом | коралова |
| R14 | латунна валторна й три невеликі дзвіночки різної висоти | охриста, тепле світло |
| R15 | нотний зошит без нот, перо, метроном | вечірнє індигове світло, світла основа |
| R16 | навушники, край рояля, маленька рослина | смарагдово-бірюзовий акцент |

**Промпт (повторити шість разів, змінюючи лише предмет і колір):**

> A small still-life 'musical corner' on a compact low pedestal (max 18% of the image height) of [lacquered / light stone / wood] base, 3/4 top view, identical camera and scale for the whole set of six. Objects: [object]. Accent colour: [colour]. Soft light from top-left, separate soft shadow layer, optional separate glow layer in the accent colour. Transparent background, 1380×1200, objects inside the central 80%. No sea, no island, no waterfall. + shared block

**Приймання:**

- усі шість поруч на мапі мають однаковий масштаб;
- кожен курс розрізняється за предметом і кольором;
- назва під зображенням читається;
- скриншоти мапи на 375 і 1440.

## 6. Набір Г — сім вечорів фестивалю (лише ТЗ, без генерації до погодження)

- **Розміри:** desktop 3344×1882 і mobile 1290×2796 на кожен вечір.
- **Шари:** `sky`, `snow` (альфа), `windows-glow` (альфа); для вечора 4 ще `bells`.
- **Композиція:** нижня половина — тиха зона для завдань.
- **Не допускати:** 7 однакових вікон зі зміненим кольором, кітчу, кліпартів, людей, тексту.

| Вечір | Сцена | Що накладає програма |
|---|---|---|
| 1 | вікно з теплим світлом, засніжені дахи, перша зірка | звукові «зірки» вище/нижче |
| 2 | засніжене подвір'я хати, тепле світло у вікнах, сліди | фраза й позначка тоніки |
| 3 | тиха зимова вулиця, вертепна скринька на санчатах як предмет | кроки пульсу |
| 4 | дзвіниця з двома латунними дзвонами (дзвони окремим шаром) | два звуки й дужка терції |
| 5 | святковий стіл, одна свічка, зимове вікно, ледь помітна ластівка | мотив «Щедрика» нотами |
| 6 | океанський обрій переходить у теплий концертний зал, без логотипів | мотив із «помилкою» |
| 7 | вікно, теплі гостинці, порожня листівка, орнамент | клавіші До4–До5 і слоти |

**Промпт-шаблон:**

> Ukrainian winter evening, [scene], real architecture and warm window light, no kitsch, no clipart, no people. Lavender, indigo and warm gold. Calm lower half reserved for interface. Layers aligned: sky, snow (transparent), windows-glow (transparent)[, bells]. Desktop 3344×1882 and a separately composed vertical 1290×2796. + shared block

## 7. Права й походження

Тимчасові растри (кропи концептів 31–35, `welcome.webp`, файли 1.1) — матеріали авторки.

Перед публічним релізом авторці потрібно письмово підтвердити, що умови генератора, яким створено концепти, дозволяють комерційне використання. До цього в `.json` стоїть позначка «підтвердити права».

Нові файли приймаю лише з полем `source`, тобто де й ким створено. Сток і сторонні зображення без перевірки прав не використовую.

## 8. Як передати

1. Покласти файли в `EarTraining_ART_ALIGNMENT/08_PRODUCTION_ASSETS/`. Тека поза git, її треба створити.
2. Перезапустити `python3 tools/art/asset-audit.py`: файли, що з'явилися, отримають розмір, альфу й SHA256.

Далі я перевіряю краї, текст і ноти, стискаю файли у WebP, інтегрую їх і роблю скриншоти з реальною нотацією.
