// «Різдвяна мандрівка Україною», V10: three festival weeks, seven concerts each, four musical
// parts in every concert (5–8 minutes of live music). The parts are built from the mechanics in
// src/festival/ui (type) on the music of src/festival/material.js (piece).
//
// Week 1 opens on 11 December, week 2 on 19 December, week 3 on 25 December (Kyiv calendar).
// ?dev=1 in the preview channel opens all three.

const t = (uk, en) => ({uk, en});

export const WEEKS = Object.freeze([
  {id: 'w1', number: 1, opens: '2026-12-11', dates: t('11–18 грудня', '11–18 December'), art: 'festival-scene-1',
    title: t('Колядницька площа під зорями', 'The carollers’ square under the stars'),
    text: t('Засніжена площа, вертепна зірка й колядники біля воріт: сім концертів народної колядки — від одного голосу до великого віча.',
      'A snowy square, the nativity star and carollers at the gate: seven concerts of the folk carol, from a single voice to a great gathering.')},
  {id: 'w2', number: 2, opens: '2026-12-19', dates: t('19–24 грудня', '19–24 December'), art: 'festival-scene-2',
    title: t('Зимовий салон при свічках', 'A winter salon by candlelight'),
    text: t('Домашня вітальня доби Лисенка: баркарола, розмова двох фортепіано, вальс і світло-тінь ладу — сім камерних концертів.',
      'A drawing room of Lysenko’s time: a barcarolle, a dialogue of two pianos, a waltz and the light and shade of mode — seven chamber concerts.')},
  {id: 'w3', number: 3, opens: '2026-12-25', dates: t('з 25 грудня', 'from 25 December'), art: 'festival-scene-3',
    title: t('Велика сцена Карнеґі-холу · Тріумф «Щедрика»', 'The great stage of Carnegie Hall · The triumph of “Shchedryk”'),
    text: t('5 жовтня 1922 року хор Олександра Кошиця заспівав «Щедрик» Миколи Леонтовича в Карнеґі-холі. Сім хорових концертів про те, як чотири ноти облетіли світ.',
      'On 5 October 1922 Oleksandr Koshyts’s choir sang Mykola Leontovych’s “Shchedryk” at Carnegie Hall. Seven choral concerts about how four notes flew around the world.')}
]);

const part = (type, title, text, cfg = {}) => ({type, title, text, ...cfg});

export const CONCERTS = Object.freeze([
  // ───────── Week 1 · the carollers' square ─────────
  {id: 'w1-c1', week: 'w1', piece: 'UA08', minutes: '5–6',
    title: t('Народження коляди з тиші', 'A carol is born from silence'),
    lead: t('Над площею тиша. Один колядник починає пісню, до нього пристає другий голос, вступають бубон і зірка — і вся громада підхоплює коляду.',
      'Silence over the square. One caroller starts the song, a second voice joins, the drum and the star come in, and the whole community takes up the carol.'),
    parts: [
      part('echo', t('Сольний голос колядника', 'The caroller sings alone'), t('Колядник співає першу фразу сам. Повтори її на клавішах: з кожною фразою пісня росте.', 'The caroller sings the first phrase alone. Repeat it on the keys: with each phrase the song grows.'), {voices: ['melody'], phrases: [0, 1, 5]}),
      part('entry', t('Народне двоголосся в терцію', 'Folk singing in thirds'), t('Пісня йде по колу. Щойно почуєш, що до колядника пристав ще один голос, торкнися кнопки — а потім скажи, де він звучить.', 'The song goes round. As soon as you hear another voice join the caroller, tap the button, then say where it sounds.'), {base: ['melody'], enter: ['second', 'bass']}),
      part('pulse', t('Бубон і різдвяна зірка', 'The drum and the Christmas star'), t('Вступає бубон. Відбивай разом із ним кожну сильну долю — і зірка засвітиться на кожному влучному ударі.', 'The drum comes in. Tap every strong beat with it, and the star lights up on every hit.'), {beats: 'strong', bars: 8}),
      part('cue', t('Кульмінація гурту', 'The whole group in full voice'), t('Ти — ведучий гурту. Давай вступ кожній партії точно на початку фрази, від найтихішої до найповнішої, аж поки не зазвучить уся площа.', 'You lead the group. Bring in each part exactly at the start of a phrase, from the quietest to the fullest, until the whole square sings.'), {order: ['second', 'bass', 'bells', 'drum']})
    ]},
  {id: 'w1-c2', week: 'w1', piece: 'UA08', minutes: '6–7',
    title: t('Діалог біля воріт', 'A dialogue at the gate'),
    lead: t('Колядники стали біля воріт і співають заспів «Добрий вечір тобі». Господар відповідає їм — і це ти.',
      'The carollers stand at the gate and sing “Good evening to you”. The host answers them, and the host is you.'),
    parts: [
      part('sameDiff', t('Заспів і приспів', 'Verse and refrain'), t('Колядники співають дві фрази. Друга повторює першу чи несе нову думку?', 'The carollers sing two phrases. Does the second repeat the first or bring a new thought?'), {pairs: [[1, 3], [2, 4], [0, 1], [1, 2]]}),
      part('echo', t('Відповідь господаря', 'The host’s reply'), t('Хор співає фразу — ти відповідаєш тією самою фразою на клавішах. Фрази довшають: від чотирьох нот до восьми.', 'The choir sings a phrase and you reply with the same phrase on the keys. The phrases grow from four notes to eight.'), {voices: ['melody', 'second'], phrases: [5, 1, 0], lengths: {guest: [4, 5, 6], soloist: [4, 6, 8]}}),
      part('cadence', t('Гармонійне закінчення строфи', 'The harmonic ending of a verse'), t('Строфа добігає кінця. Почуй три закінчення й обери те, після якого строфа справді завершена.', 'The verse comes to its end. Hear three endings and choose the one after which the verse is truly finished.'), {phrase: 5}),
      part('echo', t('Перегук на всю площу', 'Call and answer across the square'), t('Тепер у темпі: хор співає — і одразу твоя черга. Відповідай, поки триває музика.', 'Now in tempo: the choir sings and at once it is your turn. Answer while the music goes on.'), {voices: ['melody', 'second', 'bass'], phrases: [1, 2, 5], inTime: true, lengths: {guest: [4, 3, 4], soloist: [8, 3, 4]}})
    ]},
  {id: 'w1-c3', week: 'w1', piece: 'UA08', minutes: '5–6',
    title: t('Шлях Різдвяної Зірки', 'The path of the Christmas star'),
    lead: t('Вертепна зірка пливе над площею за мелодією: то ступає поруч, то перелітає, то злітає до найвищої точки. Пройди з нею три куплети.',
      'The nativity star floats over the square with the melody: it steps, it leaps, it soars to the highest point. Follow it through three verses.'),
    parts: [
      part('steps', t('Куплет 1: крок чи стрибок', 'Verse 1: a step or a leap'), t('Зірка рухається від звука до звука. Для кожного руху скажи: це сусідній крок, стрибок чи повтор?', 'The star moves from note to note. For each move say: a neighbouring step, a leap or a repeat?'), {phrases: [0, 1]}),
      part('climax', t('Куплет 2: кульмінація', 'Verse 2: the climax'), t('Ліхтарики стоять в один ряд, але звуки — на різній висоті. Торкнися ліхтарика найвищого звука: там зірка злітає найвище.', 'The lanterns stand in a row, but the notes are at different heights. Tap the lantern of the highest note: that is where the star rises highest.'), {phrases: [1, 0, 2]}),
      part('contour', t('Куплет 3: рельєф лінії', 'Verse 3: the shape of the line'), t('Перед тобою три сліди зірки на небі. Який із них намалювала ця фраза?', 'Here are three trails of the star in the sky. Which one did this phrase draw?'), {phrases: [5, 1, 0]}),
      part('echo', t('Лінія по пам’яті', 'The line from memory'), t('Зірка пролетіла й згасла. Заграй її шлях по пам’яті — без підсвічених клавіш.', 'The star has flown past and faded. Play its path from memory, with no lit keys.'), {voices: ['melody'], phrases: [1, 0], hidden: true, lengths: {guest: [5, 6], soloist: [8, 8]}})
    ]},
  {id: 'w1-c4', week: 'w1', piece: 'UA07', minutes: '6–7',
    title: t('Хода вертепу', 'The nativity procession'),
    lead: t('Вертеп рушає вулицею під «Нову радість стала». Урочистий крок і тридольне коливання колядки, а наприкінці — розгін і широке уповільнення.',
      'The nativity play moves along the street to “A new joy has come”. A solemn step and the three-beat sway of the carol, then a rush and a broad slowing at the end.'),
    parts: [
      part('meter', t('Крок на два чи коливання на три', 'A step in two or a sway in three'), t('Послухай фрагмент і відчуй, як він рухається: урочистою ходою на два чи колихається на три?', 'Listen to a fragment and feel how it moves: a solemn walk in two, or a sway in three?')),
      part('pulse', t('Разом із вертепом', 'Walking with the procession'), t('Колядка гойдається на три. Відбивай лише першу, найважчу долю кожного такту — так ступає вертеп.', 'The carol sways in three. Tap only the first, heaviest beat of each bar: that is how the procession steps.'), {beats: 'strong', bars: 6}),
      part('tempo', t('Хода прискорюється', 'The procession speeds up'), t('Слухай уважно: десь хода почне розганятися. Торкнися кнопки, щойно відчуєш прискорення. Буває, що темп так і лишається рівним.', 'Listen closely: at some point the procession will speed up. Tap the button as soon as you feel it. Sometimes the tempo stays even.'), {shape: 'accel'}),
      part('tempo', t('Фінальне уповільнення', 'The final slowing'), t('Вертеп підходить до церкви. Почуй, коли хода широко сповільнюється перед зупинкою.', 'The procession reaches the church. Hear the moment it broadens and slows before it stops.'), {shape: 'rit'})
    ]},
  {id: 'w1-c5', week: 'w1', piece: 'own-carol', minutes: '6–7',
    title: t('Дзвони вечірнього Києва', 'The bells of evening Kyiv'),
    lead: t('Над містом гудуть три дзвони: основний тон, терція й квінта. Налаштуй їх у чисте співзвуччя, знайди фальшивий обертон і склади свій передзвін.',
      'Three bells ring over the city: the root, the third and the fifth. Tune them into a pure chord, find the false overtone and compose your own peal.'),
    parts: [
      part('bellRole', t('Три дзвони', 'Three bells'), t('Вдар у кожен дзвін і послухай їх разом. Знайди дзвін, що звучить як основа співзвуччя, потім терцію й квінту.', 'Strike each bell and hear them together. Find the bell that is the foundation of the chord, then the third and the fifth.')),
      part('bellTune', t('Чисте співзвуччя', 'A pure chord'), t('Один дзвін розстроєний: співзвуччя «б’ється». Знайди його й підтягни мотузку, доки биття не зникне.', 'One bell is out of tune and the chord “beats”. Find it and pull its rope until the beating stops.')),
      part('bellFalse', t('Фальшивий обертон', 'The false overtone'), t('У голосі кожного дзвону звучать обертони. В одного з трьох дзвонів один обертон фальшивий. Котрий?', 'Every bell’s voice carries overtones. In one of the three bells one overtone is false. Which bell?')),
      part('bellCompose', t('Твій передзвін', 'Your own peal'), t('Склади власний передзвін із чотирьох дзвонів: торкайся клітинок, і місто відповість твоїм ритмом.', 'Compose your own peal on four bells: tap the cells and the city answers in your rhythm.'))
    ]},
  {id: 'w1-c6', week: 'w1', piece: 'UA08', minutes: '6–7',
    title: t('Світло Святвечора', 'The light of Holy Eve'),
    lead: t('Колядка може звучати по-старовинному, в мінорі, і по-новому, світло, у мажорі. Почуй різницю, знайди «фарбові» ноти й перебудуй лад.',
      'A carol can sound the old way, in minor, or the new way, brightly, in major. Hear the difference, find the colour notes and rebuild the mode.'),
    parts: [
      part('modePick', t('Архаїчний мінор чи світлий мажор', 'Ancient minor or bright major'), t('Та сама фраза звучить у двох ладах. Як вона звучить зараз?', 'The same phrase sounds in two modes. How does it sound now?'), {phrases: [0, 1, 2, 5]}),
      part('colour', t('Фарбові ноти', 'The colour notes'), t('Послухай фразу в мінорі, а потім у мажорі. Познач ліхтарики тих нот, що змінили барву.', 'Hear the phrase in minor, then in major. Mark the lanterns of the notes that changed colour.'), {phrases: [1, 0]}),
      part('rebuild', t('Перебудова ладу', 'Rebuilding the mode'), t('Супровід уже грає мажор, а мелодія ще в мінорі — і звучить фальшиво. Підніми фарбові ноти по одній, доки все не засвітиться.', 'The accompaniment already plays in major while the melody is still in minor, and it clashes. Raise the colour notes one by one until everything glows.'), {phrase: 1}),
      part('accomp', t('Святвечірня гармонія', 'Holy Eve harmony'), t('Мелодія звучить то в мінорі, то в мажорі. Увімкни той супровід, що їй пасує, — одним дотиком.', 'The melody sounds now in minor, now in major. Switch on the accompaniment that fits it, with one tap.'), {phrases: [0, 1, 2]})
    ]},
  {id: 'w1-c7', week: 'w1', piece: 'UA08', minutes: '7–8',
    title: t('Велике віче на площі', 'The great gathering on the square'),
    lead: t('Гранд-фінал першого тижня. Усі колядники на площі: ти керуєш вступами хору, ведеш діалог і завершуєш вечір власним соло на українському ладу.',
      'The grand finale of week one. All the carollers are on the square: you lead the choir’s entries, hold the dialogue and close the evening with your own solo in the Ukrainian mode.'),
    parts: [
      part('cue', t('Вступи хору', 'The choir’s entries'), t('Хор чекає твого знаку. Давай вступ кожній групі точно на початку фрази.', 'The choir waits for your sign. Bring in each group exactly at the start of a phrase.'), {order: ['second', 'bass', 'drum', 'bells']}),
      part('echo', t('Діалог із колядниками', 'Dialogue with the carollers'), t('Колядники співають довгі фрази — відповідай повністю, нота в ноту.', 'The carollers sing long phrases: answer in full, note for note.'), {voices: ['melody', 'second', 'bass'], phrases: [0, 1, 5], lengths: {guest: [6, 6, 4], soloist: [8, 8, 4]}}),
      part('modeFind', t('Український лад', 'The Ukrainian mode'), t('Багато українських пісень звучать в особливому ладу: у мінорі дві ноти підняті, і з’являється «українська» барва. Знайди їх на клавішах.', 'Many Ukrainian songs sound in a special mode: two notes of the minor are raised and the “Ukrainian” colour appears. Find them on the keys.')),
      part('solo', t('Фінальне соло', 'The final solo'), t('Весь гурт грає, а клавіші налаштовані на український лад — жодна нота не сфальшивить. Імпровізуй і заверши вечір.', 'The whole group plays and the keys are tuned to the Ukrainian mode, so no note can be false. Improvise and close the evening.'), {mode: 'ukrainian'})
    ]},

  // ───────── Week 2 · the winter salon ─────────
  {id: 'w2-c1', week: 'w2', piece: 'UA05', minutes: '6–7',
    title: t('Баркарола: човен на хвилях', 'Barcarolle: a boat on the waves'),
    lead: t('Баркарола — пісня човняра. Хвилі колишуть її на дві великі долі, а під мелодією пливуть супровід і бас.',
      'A barcarolle is a boatman’s song. The waves rock it in two big beats, while the accompaniment and the bass flow under the melody.'),
    parts: [
      part('meter', t('Хвилі на дві долі', 'Waves in two beats'), t('Фрагмент колихається на дві великі хвилі чи кружляє на три, як вальс?', 'Does the fragment rock in two big waves, or turn in three like a waltz?')),
      part('pulse', t('Весло в такт', 'The oar in time'), t('Відбивай перший удар кожного такту — як весло, що занурюється у воду.', 'Tap the first beat of every bar, like an oar dipping into the water.'), {beats: 'strong', bars: 6}),
      part('silent', t('Голоси вітальні', 'The voices of the drawing room'), t('Звучать усі голоси. Щойно один із них замовкне, торкнися його доріжки на пульті.', 'All the voices sound. As soon as one of them falls silent, tap its track on the desk.')),
      part('contour', t('Лінія баркароли', 'The line of the barcarolle'), t('Який слід лишила мелодія на воді?', 'Which trail did the melody leave on the water?'), {phrases: [0, 1, 2]})
    ]},
  {id: 'w2-c2', week: 'w2', piece: 'own-salon', minutes: '5–6',
    title: t('Розмова двох фортепіано', 'A conversation of two pianos'),
    lead: t('У вітальні два фортепіано: одне ставить музичне запитання, друге відповідає. Стань тим, хто завершує розмову.',
      'Two pianos in the drawing room: one asks a musical question, the other answers. Be the one who ends the conversation.'),
    parts: [
      part('dialogue', t('Запитання й відповідь', 'Question and answer'), t('Піаніст ставить запитання. Обери відповідь, після якої розмова справді завершена.', 'The pianist asks a question. Choose the answer after which the conversation is truly over.')),
      part('echo', t('Відлуння фрази', 'The echo of a phrase'), t('Повтори фразу вальсу на клавішах.', 'Repeat the waltz phrase on the keys.'), {voices: ['melody'], phrases: [0, 1]}),
      part('cadence', t('Завершення періоду', 'The end of the period'), t('Обери закінчення, після якого вальс завершується вдома.', 'Choose the ending after which the waltz ends at home.'), {phrase: 1}),
      part('echo', t('Діалог у темпі', 'Dialogue in tempo'), t('Тепер відповідай у темпі, поки грає супровід.', 'Now answer in tempo while the accompaniment plays.'), {voices: ['melody', 'bass', 'inner'], phrases: [0, 1], inTime: true})
    ]},
  {id: 'w2-c3', week: 'w2', piece: 'UA05', minutes: '5–6',
    title: t('Свічки гаснуть по одній', 'The candles go out one by one'),
    lead: t('Кожен голос баркароли — свічка. Коли свічка гасне, голос замовкає. Почуй, котрий, і поверни світло.',
      'Each voice of the barcarolle is a candle. When a candle goes out, its voice falls silent. Hear which one and bring the light back.'),
    parts: [
      part('silent', t('Перша свічка', 'The first candle'), t('Торкнися доріжки голосу, що замовк.', 'Tap the track of the voice that fell silent.')),
      part('entry', t('Свічка спалахує знову', 'A candle flares again'), t('Голос повертається. Торкнися кнопки, щойно почуєш його, і скажи, де він звучить.', 'A voice returns. Tap the button as soon as you hear it and say where it sounds.'), {base: ['melody'], enter: ['bass', 'motion']}),
      part('silent', t('Друга свічка', 'The second candle'), t('Голоси знову гаснуть — тепер швидше.', 'The voices go out again, faster now.'), {fast: true}),
      part('cue', t('Усі свічки', 'All the candles'), t('Запали свічки по черзі — кожну на початку фрази.', 'Light the candles in turn, each at the start of a phrase.'), {order: ['bass', 'motion', 'inner']})
    ]},
  {id: 'w2-c4', week: 'w2', piece: 'own-salon', minutes: '6–7',
    title: t('Світло й тінь ладу', 'The light and shade of mode'),
    lead: t('Той самий вальс у мажорі світлий, як свічки, у мінорі — задумливий, як вечір за вікном.',
      'The same waltz is bright as candles in major and thoughtful as the evening outside in minor.'),
    parts: [
      part('accomp', t('Супровід вітальні', 'The drawing-room accompaniment'), t('Мелодія тут без терції, тож пасують обидва супроводи. Почуй, у якому ладі грає піаніст.', 'The melody has no third here, so both accompaniments fit. Hear which mode the pianist plays.'), {phrases: [0, 1, 0], listenOnly: true}),
      part('modePick', t('Мажор чи мінор', 'Major or minor'), t('Як звучить вальс зараз?', 'How does the waltz sound now?'), {phrases: [0, 1, 0, 1], full: true}),
      part('colour', t('Нота, що змінює світло', 'The note that changes the light'), t('Послухай супровід у мінорі й мажорі. Познач акорди, де змінилася барва.', 'Hear the accompaniment in minor and major. Mark the chords where the colour changed.'), {phrases: [0], chords: true}),
      part('accomp', t('Вечір у вітальні', 'An evening in the drawing room'), t('Обирай супровід, що пасує мелодії, одним дотиком.', 'Choose the accompaniment that fits the melody with one tap.'), {phrases: [0, 1, 0], usePiece: 'own-carol'})
    ]},
  {id: 'w2-c5', week: 'w2', piece: 'own-lullaby', minutes: '5–6',
    title: t('Вальс при свічках', 'A waltz by candlelight'),
    lead: t('Вальс кружляє на три, а піаніст дихає разом із музикою: то підганяє, то притримує темп.',
      'The waltz turns in three, and the pianist breathes with the music, now pushing ahead, now holding back.'),
    parts: [
      part('meter', t('Кружляння на три', 'Turning in three'), t('Вальс на три чи марш на два?', 'A waltz in three or a march in two?')),
      part('pulse', t('Перший крок вальсу', 'The first step of the waltz'), t('Відбивай першу долю кожного такту.', 'Tap the first beat of every bar.'), {beats: 'strong', bars: 8}),
      part('tempo', t('Піаніст підганяє', 'The pianist presses on'), t('Торкнися кнопки, щойно відчуєш прискорення.', 'Tap the button as soon as you feel it speed up.'), {shape: 'accel'}),
      part('tempo', t('Піаніст притримує', 'The pianist holds back'), t('Торкнися кнопки, щойно відчуєш уповільнення.', 'Tap the button as soon as you feel it slow down.'), {shape: 'rit'})
    ]},
  {id: 'w2-c6', week: 'w2', piece: 'UA05', minutes: '5–6',
    title: t('Нотний альбом', 'The music album'),
    lead: t('Сторінки нотного альбому: мелодія баркароли то пливе поруч, то злітає. Простеж її рельєф і заграй по пам’яті.',
      'Pages of a music album: the barcarolle melody now floats along, now soars. Trace its shape and play it from memory.'),
    parts: [
      part('steps', t('Крок чи стрибок', 'A step or a leap'), t('Для кожного руху мелодії скажи: крок, стрибок чи повтор?', 'For each move of the melody say: a step, a leap or a repeat?'), {phrases: [0, 2]}),
      part('climax', t('Найвища нота', 'The highest note'), t('Торкнися ліхтарика найвищого звука.', 'Tap the lantern of the highest note.'), {phrases: [0, 1, 2]}),
      part('contour', t('Рельєф фрази', 'The shape of the phrase'), t('Який слід намалювала фраза?', 'Which trail did the phrase draw?'), {phrases: [1, 2, 0]}),
      part('echo', t('По пам’яті', 'From memory'), t('Заграй фразу по пам’яті.', 'Play the phrase from memory.'), {voices: ['melody'], phrases: [0], hidden: true, lengths: {guest: [4], soloist: [5]}})
    ]},
  {id: 'w2-c7', week: 'w2', piece: 'own-salon', minutes: '6–8',
    title: t('Салонна імпровізація', 'A salon improvisation'),
    lead: t('Вечір у вітальні завершується імпровізацією: гості грають по черзі, а ти — останнім.',
      'The evening in the drawing room ends with an improvisation: the guests play in turn, and you play last.'),
    parts: [
      part('cue', t('Гості сідають до інструментів', 'The guests sit down at the instruments'), t('Давай вступ кожному голосу на початку фрази.', 'Bring in each voice at the start of a phrase.'), {order: ['bass', 'inner', 'bells']}),
      part('echo', t('Мотив господині', 'The hostess’s motif'), t('Повтори мотив вальсу.', 'Repeat the waltz motif.'), {voices: ['melody', 'bass'], phrases: [0, 1]}),
      part('modeFind', t('Барва ладу', 'The colour of the mode'), t('Вальс звучить у гармонічному мінорі. Знайди ноту, що відрізняє його від звичайного мінору.', 'The waltz is in harmonic minor. Find the note that sets it apart from the ordinary minor.'), {mode: 'harmonic'}),
      part('solo', t('Твоя імпровізація', 'Your improvisation'), t('Клавіші налаштовані на лад вальсу. Грай!', 'The keys are tuned to the mode of the waltz. Play!'), {mode: 'harmonic'})
    ]},

  // ───────── Week 3 · Carnegie Hall ─────────
  {id: 'w3-c1', week: 'w3', piece: 'UA01', minutes: '5–6',
    title: t('Чотири ноти, що облетіли світ', 'Four notes that flew around the world'),
    lead: t('«Щедрик» починається з мотиву з чотирьох звуків, що повторюється знову й знову. Вивчи його напам’ять.',
      '“Shchedryk” begins with a four-note motif that repeats again and again. Learn it by heart.'),
    parts: [
      part('echo', t('Мотив', 'The motif'), t('Повтори мотив сопрано.', 'Repeat the sopranos’ motif.'), {voices: ['soprano'], phrases: [0, 1]}),
      part('sameDiff', t('Той самий мотив?', 'The same motif?'), t('Хор співає двічі. Друга фраза — та сама чи інша?', 'The choir sings twice. Is the second phrase the same or different?'), {pairs: [[1, 2], [3, 4], [1, 3]]}),
      part('pulse', t('Пульс на три', 'The pulse in three'), t('Відбивай першу долю кожного такту.', 'Tap the first beat of every bar.'), {beats: 'strong', bars: 8}),
      part('echo', t('Мотив по пам’яті', 'The motif from memory'), t('Заграй мотив по пам’яті.', 'Play the motif from memory.'), {voices: ['soprano'], phrases: [1], hidden: true})
    ]},
  {id: 'w3-c2', week: 'w3', piece: 'UA01', minutes: '6–7',
    title: t('Голоси вступають по черзі', 'The voices enter one by one'),
    lead: t('Леонтович будує «Щедрик» як ланцюг: до сопрано додаються альти, тенори, баси.',
      'Leontovych builds “Shchedryk” as a chain: the altos, tenors and basses join the sopranos.'),
    parts: [
      part('entry', t('Вступ альтів', 'The altos enter'), t('Торкнися кнопки, щойно почуєш новий голос.', 'Tap the button as soon as you hear a new voice.'), {base: ['soprano'], enter: ['alto', 'tenor']}),
      part('voices', t('Скільки голосів', 'How many voices'), t('Скільки голосів співає зараз?', 'How many voices are singing now?')),
      part('steps', t('Рух басів', 'The basses’ line'), t('Крок, стрибок чи повтор?', 'A step, a leap or a repeat?'), {phrases: [3]}),
      part('cue', t('Ланцюг голосів', 'The chain of voices'), t('Давай вступ кожній партії хору на початку фрази.', 'Bring in each part of the choir at the start of a phrase.'), {order: ['alto', 'tenor', 'bass']})
    ]},
  {id: 'w3-c3', week: 'w3', piece: 'UA01', minutes: '5–6',
    title: t('Скільки голосів у хорі', 'How many voices in the choir'),
    lead: t('У Карнеґі-холі хор то співає повною силою, то лишає один голос. Почуй фактуру.',
      'At Carnegie Hall the choir now sings at full strength, now leaves a single voice. Hear the texture.'),
    parts: [
      part('voices', t('Один, два, три чи чотири', 'One, two, three or four'), t('Скільки голосів звучить?', 'How many voices are sounding?')),
      part('silent', t('Хто замовк', 'Who fell silent'), t('Торкнися доріжки голосу, що замовк.', 'Tap the track of the voice that fell silent.')),
      part('entry', t('Хто вступив', 'Who came in'), t('Торкнися кнопки, щойно почуєш новий голос.', 'Tap the button as soon as you hear a new voice.'), {base: ['soprano', 'alto'], enter: ['bass', 'tenor']}),
      part('voices', t('Фактура цілком', 'The whole texture'), t('Ще раз: скільки голосів?', 'Once more: how many voices?'), {later: true})
    ]},
  {id: 'w3-c4', week: 'w3', piece: 'UA01', minutes: '6–7',
    title: t('Генеральна репетиція', 'The dress rehearsal'),
    lead: t('Перед прем’єрою диригент слухає кожну партію. В одній закралася неправильна нота.',
      'Before the premiere the conductor listens to each part. A wrong note has crept into one of them.'),
    parts: [
      part('fix', t('Фальшива нота', 'The false note'), t('Знайди ноту, що сфальшивила, і постав правильну.', 'Find the note that went wrong and put the right one in its place.'), {phrases: [1, 3]}),
      part('sameDiff', t('Як у партитурі?', 'As in the score?'), t('Фраза звучить як у партитурі чи інакше?', 'Does the phrase sound as in the score or differently?'), {pairs: [[1, 1], [1, 3], [3, 3]], altered: true}),
      part('fix', t('Ще одна партія', 'One more part'), t('Ще одна фальшива нота.', 'One more false note.'), {phrases: [4, 2]}),
      part('echo', t('Партія сопрано', 'The soprano part'), t('Заграй фразу сопрано.', 'Play the soprano phrase.'), {voices: ['soprano', 'alto'], phrases: [1]})
    ]},
  {id: 'w3-c5', week: 'w3', piece: 'UA01', minutes: '6–7',
    title: t('Мінор «Щедрика»', 'The minor of “Shchedryk”'),
    lead: t('«Щедрик» звучить у мінорі. А якби в мажорі? Почуй, як одна нота змінює все світло.',
      '“Shchedryk” sounds in minor. What if it were in major? Hear how one note changes all the light.'),
    parts: [
      part('modePick', t('Мінор чи мажор', 'Minor or major'), t('Як звучить мотив зараз?', 'How does the motif sound now?'), {phrases: [1, 3, 1, 4]}),
      part('colour', t('Фарбова нота', 'The colour note'), t('Познач ноти, що змінили барву.', 'Mark the notes that changed colour.'), {phrases: [1]}),
      part('rebuild', t('Перебудова', 'Rebuilding'), t('Підніми фарбові ноти мелодії, щоб вона пасувала мажорному хору.', 'Raise the colour notes of the melody so that it fits the choir in major.'), {phrase: 1}),
      part('accomp', t('Хор у ладі', 'The choir in mode'), t('Увімкни супровід, що пасує мелодії.', 'Switch on the accompaniment that fits the melody.'), {phrases: [1, 3, 4]})
    ]},
  {id: 'w3-c6', week: 'w3', piece: 'UA01', minutes: '6–7',
    title: t('Диригент Кошиць', 'Conductor Koshyts'),
    lead: t('Олександр Кошиць провів хор через пів світу. Стань за диригентський пульт.',
      'Oleksandr Koshyts led his choir across half the world. Take the conductor’s stand.'),
    parts: [
      part('cue', t('Вступи партій', 'The parts enter'), t('Давай вступ кожній партії на початку фрази.', 'Bring in each part at the start of a phrase.'), {order: ['alto', 'tenor', 'bass']}),
      part('pulse', t('Диригентська сітка', 'The conductor’s beat'), t('Показуй першу долю кожного такту.', 'Show the first beat of every bar.'), {beats: 'strong', bars: 8}),
      part('tempo', t('Широке закінчення', 'A broad ending'), t('Торкнися кнопки, щойно хор почне сповільнюватися.', 'Tap the button as soon as the choir starts to slow down.'), {shape: 'rit'}),
      part('entry', t('Останній вступ', 'The last entry'), t('Торкнися кнопки, щойно почуєш новий голос.', 'Tap the button as soon as you hear a new voice.'), {base: ['soprano'], enter: ['bass']})
    ]},
  {id: 'w3-c7', week: 'w3', piece: 'UA01', minutes: '7–8',
    title: t('Тріумф у Карнеґі-холі', 'Triumph at Carnegie Hall'),
    lead: t('Гранд-фінал фестивалю. Зала аплодує стоячи: «Щедрик» звучить повним хором, а ти завершуєш вечір власним соло.',
      'The grand finale of the festival. The hall gives a standing ovation: “Shchedryk” sounds with the full choir, and you close the evening with your own solo.'),
    parts: [
      part('echo', t('Мотив, що відкрив світ', 'The motif that opened the world'), t('Повтори мотив.', 'Repeat the motif.'), {voices: ['soprano', 'alto', 'tenor', 'bass'], phrases: [3, 4]}),
      part('cue', t('Повний хор', 'The full choir'), t('Давай вступи всім партіям.', 'Bring in all the parts.'), {order: ['alto', 'tenor', 'bass']}),
      part('modeFind', t('Барва мінору', 'The colour of the minor'), t('Знайди в гармонічному мінорі ноту, що тягне до опори й дає мінору напругу.', 'Find the note of harmonic minor that pulls towards the support and gives the minor its tension.'), {mode: 'harmonic'}),
      part('solo', t('Соло тріумфу', 'The solo of triumph'), t('Хор тримає гармонію, а клавіші налаштовані на гармонічний мінор — жодна нота не сфальшивить. Грай!', 'The choir holds the harmony and the keys are tuned to harmonic minor, so no note can be false. Play!'), {mode: 'harmonic'})
    ]}
]);

export const CONCERT_IDS = CONCERTS.map(c => c.id);
export const concertsOf = weekId => CONCERTS.filter(c => c.week === weekId);
export const concertById = id => CONCERTS.find(c => c.id === id) ?? null;
export const weekById = id => WEEKS.find(w => w.id === id) ?? null;
