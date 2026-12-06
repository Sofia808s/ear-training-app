# 05. Курс із 60 уроків і решта 54

## 1. Що існує

- `src/course/curriculum.js` містить 60 специфікацій: мета, передумови, вправи, матеріал, правило, завершення, `ready`. Усі 60 технічно виконувані. 58 уроків працюють на спільних контролерах, 2 мають спеціальні (Master Brief §23). Наявність не означає педагогічної якості (Master Brief §9, §24).
- `docs/stage03-course-plan.json` містить план Stage 03 для 60 уроків з полями theory, listeningCues, typicalMistakes, demonstrations, independentPractice, musicalApplication, completion, sceneTypes, artwork, story, assessment, provenance. Його scope: «художньо реалізовано шість, інші 54 зберігають попередній інтерфейс; план не є новим навчальним прогресом».
- `docs/stage045-course-audit.md` містить аудит 60 уроків: мета, слухова операція, передумови, ризик дублювання, прогалини, послідовність. Порядок уроків не змінено.
- `src/pedagogy/atlas.js` описує 58 понять, `plans.js` містить плани для 60 уроків.
- `verification/course-status.json`: implemented 60, planned 0.

## 2. Перелік (ID · назва), порядок не змінювати до спільного рішення

**Курс 1 — Відкриваємо музику (12):**
1. `pitch-direction` Куди рухається звук? ✅ прийнятий пілот
2. `feel-pulse` Відчуй пульс ✳ пілот
3. `sound-duration` Довго чи коротко?
4. `living-melody` Мелодія оживає
5. `repeat-rhythm` Повтори ритм
6. `sound-memory` Звукова пам'ять
7. `step-or-leap` Крок чи стрибок?
8. `strong-beat` Сильна доля
9. `melodic-echo` Мелодичне відлуння
10. `question-answer` Музичне запитання і відповідь
11. `first-laboratory` Музична лабораторія
12. `music-explorer` Місія: музичний дослідник

**Курс 2 — Звуки та відстані (10):**
13. `interval-distance`
14. `unison-octave`
15. `seconds`
16. `thirds` ✳ пілот
17. `fourth-fifth`
18. `sixths-sevenths`
19. `tritone`
20. `interval-texture`
21. `rhythm-combinations`
22. `distance-mission`

**Курс 3 — Відчуваємо тональність (10):**
23. `tonic` ✳ пілот
24. `stable-unstable`
25. `major-mode`
26. `minor-mode`
27. `mode-recognition`
28. `degrees-one-three`
29. `degrees-four-seven`
30. `meter-two-three`
31. `meter-four`
32. `tonality-mission`

**Курс 4 — Чуємо гармонію (10):**
33. `chord-concept`
34. `major-minor-chords`
35. `altered-triads`
36. `chord-inversions` ✳ пілот
37. `hear-bass`
38. `seventh-chords`
39. `harmonic-gravity`
40. `harmonic-progressions`
41. `chord-arpeggios`
42. `harmony-mission`

**Курс 5 — Музична мова (9):**
43. `motif-phrase`
44. `melody-development`
45. `syncopation`
46. `dotted-rhythm`
47. `triplets`
48. `melodic-dictation` ✳ пілот
49. `rhythmic-dictation`
50. `two-voices`
51. `language-mission`

**Курс 6 — Слухаємо як музиканти (9):**
52. `musician-intervals`
53. `musician-modes`
54. `musician-harmony`
55. `rhythm-mastery`
56. `melody-mastery`
57. `combined-dictation`
58. `improvisation`
59. `create-phrase`
60. `final-mission`

Повні українські назви та аналітичні рядки наведено в `docs/stage045-course-audit.md`.

## 3. Висновки аудиту (рекомендації, які потребують погодження) [ЧЕРНЕТКА]

1. Не переставляти уроки до спільного перегляду аудиту.
2. Ноти, наукові октави, клавіатура, дієзи й бемолі не є явними навчальними цілями. Запропоновано короткі слухові мікровведення в №1, №7 і №13. До №15–19 показати тон і півтон на білих і чорних клавішах. Абсолютний слух не перевіряти.
3. До №36 явно відновити терцію й чисту кварту з №16–17. Розкладене звучання передує одночасному. Бас — це найнижчий реальний звук, а не завжди основний тон.
4. №10 вводить інтуїтивне повернення фрази. №23 — тональну опору після контексту. №24–29 — функції ступенів. Лад не підміняється емоційним ярликом, тоніка не впізнається з ізольованої ноти.
5. №2 вводить пульс, тому pulse і duration у його передумовах треба відокремити від цілей. Ритм, метр, синкопа, пунктир і тріолі вводяться поступово. Ритм не оцінюється лише кількістю натискань.
6. До №48 потрібна практична грамотність запису: лінійки, порядок висот, опорна нота, повтори. До №49 — окреме введення запису тривалостей. №57 поєднує вже засвоєні операції.
7. Для кожної навички: демонстрація → змістовна опора → її зняття → новий незалежний матеріал → музичне застосування. Перша самостійна відповідь, допомога і творчість зберігаються окремо.

Ризики дублювання (матеріал, а не доведене дублювання коду):
- №12 `music-explorer` перетинається з №3–6;
- №5 `repeat-rhythm` перетинається з №21 `rhythm-combinations`;
- №6 `sound-memory` перетинається з №7.

## 4. Прогалина «музичного застосування» [ПЕРЕВІРЕНО В КОДІ/ПЛАНІ]

26 уроків мають `musicalApplication.implemented: false` (Master Brief §27 також згадує 26):

`strong-beat`, `interval-distance`, `unison-octave`, `seconds`, `thirds`, `fourth-fifth`, `sixths-sevenths`, `tritone`, `distance-mission`, `stable-unstable`, `minor-mode`, `mode-recognition`, `degrees-one-three`, `degrees-four-seven`, `meter-two-three`, `meter-four`, `chord-concept`, `major-minor-chords`, `altered-triads`, `chord-inversions`, `hear-bass`, `seventh-chords`, `harmonic-gravity`, `harmonic-progressions`, `harmony-mission`, `language-mission`.

`thirds` і `chord-inversions` отримали місії в пілотах, але план не оновлено.

## 5. Як переходити до 54 [ПОГОДЖЕНО як порядок, ЧЕРНЕТКА як деталі]

- Лише після приймання п'яти пілотів і спільного перегляду аудиту з авторкою.
- Переходити групами на спільних механіках, перевірених у пілотах: ритмічний автомат (pulse), інтервальна порівняльна шкала (thirds), тональний контекст (tonic), акордова шкала (inversions), нотний зошит і введення (dictation).
- Кожен урок отримує власну історію, лабораторію, місію та фінал «Музика зблизька» на справжньому творі. Шаблонна генерація не допускається.
- Під час міграції збільшувати `spec.revision` або версію checkpoint, щоб відновлена спроба не оцінювалась за іншим завданням.
- Решта 54 у браузері повторно не проходились: файли збережено, регресійні тести виконано [ЗІ ЗВІТУ].

## 6. Відсутнє

- Сценарії й художні матеріали нової системи для будь-якого з 54 уроків.
- Репертуар фінальних історій для 54 уроків. Кандидати можна частково брати з 20 творів Music ([06](06_EXPLORE_AND_PRODUCT.md)), але це не погоджено.
- Повний текст аудиту не передавався ChatGPT. Його рекомендації ще не обговорювались з авторкою.
