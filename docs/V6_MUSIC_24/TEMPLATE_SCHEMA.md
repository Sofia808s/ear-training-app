# Схема музичних досліджень A / B / C / D

Один формат `eartraining.music.exploration.v1` для всіх 24 творів (`src/music/explorations/<id>.json`, лише preview-канал). Конфіг перевіряє `resolveExploration()` (`src/music/exploration.js`) щодо фактичного timeline: будь-яке твердження, що не збігається з нотами, зупиняє завантаження з поясненням.

## Спільні поля (усі шаблони)

| Поле | Зміст | Перевірка |
|---|---|---|
| `schema`, `id`, `workId`, `template`, `templateVersion`, `locale` | Ідентифікація | `template` ∈ A, B, C, D |
| `edition`, `specEdition`, `editionNote` | Редакція timeline і редакція специфікації | перше слово `edition` = перше слово редакції timeline |
| `title`, `question`, `entry`, `about`, `sceneNote`, `sceneInfo`, `laneNote` | Тексти сцени | лише текст, без нот |
| `timelineKind` | `full` або `projection` (шаблон B з ролями) | має збігатися з завантаженим timeline |
| `graded: false`, `xp: false` | Без оцінки й XP | обов'язково |
| `voices` {key: {layer, label, display}} | Семантичні голоси → шари партитури | шар існує, `label` = назва шару в партитурі; `display` — назва на сторінці |
| `voiceGroups`, `windows` {startBeat, endBeat} | Групи голосів і навчальні вікна в долях | межі в межах твору; кожен голос кроку звучить у вікні |
| `visualization` | `voiceOrder`, `voiceColors`, `showMeasureLines`, `laneWeights` | кольори #rrggbb |
| `meterPolicy` | `unknown-no-measure-labels` — номерів тактів не показувати | — |
| `scope.excludedSourceLayers` | Шари джерела, що не входять у дослідження | шар мовчить у кожному вікні |
| `steps[]` | `id, title, instruction, window, audibleGroups, playbackMode (once/loop), action, actionLabel, completion, discovery` | див. дії нижче |
| `controls`, `exit` | Мікшер, швидкість, повтор; повернення до уривка без автозапуску | — |
| `comparison`, `comparisons` | Точний повтор: ті самі ноти (відносний початок, висота, тривалість) | збіг нота в ноту |
| `focusEvidence` {name: [noteId]} | Ноти для підсвічування | id існують |
| `windowEvidence` | Ноти вікон зі специфікації | множини id = фактичні ноти |
| `sourceEvidence` | Хеш timeline на момент авторства | SHA-256 збігається з пакетом |

Дії кроків: `listen` (вікно до кінця), `enable-voice-group` (додати групу без зсуву позиції), `compare` (окремі кнопки A/B, кожен фрагмент ≥ 85 % реально звучного часу, другий не стартує сам), `pulse-tap` (шаблон C), `free-exploration` (вільно, без обов'язкового завершення).

## A — голоси й вступи
`entryBeats`, `cycles`, `attackGroups`, `chordLines` у кроках — кожна позначка перевіряється за нотами (вступ = справжня перша атака; цикл = точне повторення нот; група = точна кількість атак на долю).

## B — ролі
`roleProjection` (класифікація нот за ролями, `timelineKind: projection`), `harmonyCards` (класи висот нот, що починаються у вікні), `laneNote` / `sceneNote` для пояснень. Ролі визначено за нотами, а не за руками.

## C — пульс і ритм
```
rhythm: {pulseBeat, barBeat, subdivisionBeat, originBeat, grouping, countInPulses,
         pulsePositionsByWindow: {window: [beat…]}, tapFeedback: "visual-only-ungraded",
         clock: "outputClock", optionalMetronome: true}
steps[].action = "pulse-tap", pulseMode = guided | independent, completion = "pulse-listened"
```
Перевірки (`src/music/pulse.js`): пульс рівний, у фазі з `originBeat`, покриває вікно; `barBeat = pulseBeat × grouping`; відлік — один такт; такт партитури = `barBeat`, сильні долі на початку тактів (інакше сітка позначається як навчальна). 6/8 — дві пунктирні чверті (1.5) по три восьмі.
Звук: клік спільного транспорту на власній шині (вмикання — лише гучність), відлік лише після «Слухати», скасування з паузою/перемотуванням/виходом. Натискання — на аудіогодиннику, не оцінюються, без XP; крок «прослухано» або «відстукано».

## D — мотиви, фрази й локальна форма
```
form: {blocks: [{window, label, kind}], comparisonScale: "shared-beat-and-pitch", showOnlyLocalForm: true}
kind ∈ intro, theme, return, variant, related, ending, contrast
evidenceChecks: [
  {type: "same-rhythm-contour", windows, voice},
  {type: "attack-count-contrast", windows, voice},
  {type: "first-attacks-match", windows, voice, count},
  {type: "transposed-note-ids", first, second, semitones: ±12}]
freeWindows: [window…]   // інакше блоки форми + вікно вільного кроку
```
Перевірки (`src/music/form.js`): кожне твердження за нотами; `first-attacks-match` відхиляє, якщо збігається більше атак, ніж заявлено; `same-rhythm-contour` відхиляє точний повтор. Для кожної пари A/B обчислюється `relation`: exact · transposed · same-rhythm-contour · shared-start (обчислена довжина спільного початку) · partial · contrast · different. Рядки A/B мають спільну шкалу долей і висот на голос. Вибір блоку (`chooseWindow`) ніколи не запускає звук.
