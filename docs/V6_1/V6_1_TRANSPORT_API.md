# V6.1 — API музичного контролера синхронізації

Файл: `src/music/transport.js`. Хук для React: `src/music/use-music-transport.js`.
Дані: `src/music/registry.js`, `src/music/timeline.js`, `src/music/tempo-map.js`.
Це фактичний API, перевірений тестами `tests/v6-music.test.js`. Шаблони A/B/C/D мають користуватися лише ним.

## 1. Спільна інфраструктура (другого рушія немає)

| Що | Звідки | Як використано |
|---|---|---|
| AudioContext, вихідний gain | `LessonAudio.prepare()` (`src/core/audio.js`) | через новий місток `claimChannel()` |
| Інструмент (Salamander / VCSL) | `LessonAudio.prepareInstrument()` → `createPianoProvider` (`src/audio/piano.js`) | семпли готуються лише для пар (висота, динаміка) завантаженої партитури |
| Реєстр голосів і зупинка | `LessonAudio.nodes`, `stop()` | новий місток `adoptVoice(node)`; будь-який `audio.stop()` глушить і музику |
| Токен відтворення | `LessonAudio.version` | новий місток `ownsChannel(version)` |
| Аудіогодинник для графіки | `outputClock()` (`src/core/audio-timing.js`) | позиція = те, що чути зараз (latency враховано) |
| Статус «Готуємо звук…» | `audioStatus` (`src/core/playback-status.js`) | `preparing` / `playing` / `idle` |

Транспорт теоретичних історій (`src/audio/transport.js`, `createStoryTransport`) не змінено.

## 2. Створення

```js
import {createMusicTransport, SPEEDS} from './src/music/transport.js';
const transport = createMusicTransport(services.audio);      // спільний LessonAudio
// у React:
const [transport, state] = useMusicTransport(services.audio); // dispose при виході з екрана
```

## 3. Дані

```js
const registry = musicRegistry();                 // один на сторінку
const work = await registry.get('UA02');          // або V5-аліас: get('dudaryk')
const excerpt = await registry.timeline('UA02', 'excerpt'); // слухацький фрагмент
const full = await registry.timeline('UA02', 'full');       // повна партитура з навчальними вікнами
transport.load({workId: 'UA02', kind: 'excerpt', timeline: excerpt});
```

`load()` ніколи не запускає звук. Зміна партитури зупиняє попередню, скидає позицію, повтор і голоси.
Фрагмент і повна партитура мають окремі часові координати: вікна повної партитури відтворюються лише після `load(... 'full' ...)`.

## 4. Методи

| Метод | Що робить |
|---|---|
| `load({workId, kind, timeline})` | Завантажує підготовлену партитуру. Стан `ready`. |
| `play()` → `Promise<boolean>` | Зупиняє будь-який інший звук застосунку, готує семпли, грає з поточної позиції. Ноти, що тривають через точку старту, звучать з правильним зсувом семпла й залишковою тривалістю. |
| `pause()` | Зберігає позицію, скасовує всі заплановані події (нова епоха), глушить голоси. |
| `toggle()` | play / pause. |
| `stop()` | Пауза й повернення на 0 (або на початок діапазону). |
| `restart()` | `stop()` + `play()`. |
| `seek(seconds)` | Позиція в секундах партитури (темп 1×). Якщо грало — продовжує з нової точки. |
| `seekBeat(beat)` | Те саме в чвертних долях через tempo map. |
| `setSpeed(v)` | `v ∈ SPEEDS = [0.5, 0.75, 1, 1.25]`. Змінює лише розклад; `playbackRate` семплів не змінюється, тож висота та сама. Під час гри — переякорення з поточної позиції. |
| `setLoop({start, end, repeat = true} \| null)` | Діапазон у секундах партитури. `repeat:false` — зіграти один раз і зупинитися на `end` (стан `ended`). Зміна під час гри скасовує застарілі події. |
| `setLoopWindow(windowId, {repeat})` | Діапазон за навчальним вікном (`studyWindows`) завантаженої партитури. |
| `setMuted(layerId, bool)`, `setSolo(layerId, bool)`, `clearVoices()` | Лише плавна зміна gain шару (20 мс). Позиція й розклад не змінюються. |
| `subscribe(listener)` → `unsubscribe` | Події стану (статус, швидкість, діапазон, голоси, помилка). Не для позиції. |
| `getState()` | Знімок єдиного музичного стану (нижче). |
| `frame()` | Позиція для кадру графіки з аудіогодинника. Викликати в `requestAnimationFrame`. |
| `dispose()` | Глушить голоси, зупиняє планувальник, від'єднує шини, знімає слухачів. Після цього `play()` повертає `false`. |

## 5. Єдиний музичний стан (`getState()`)

```js
{
  workId, kind,                 // 'excerpt' | 'full'
  status,                       // 'idle' | 'ready' | 'preparing' | 'playing' | 'paused' | 'ended' | 'error'
  positionSeconds,              // секунди партитури при 1×
  positionBeat,                 // чвертні долі (tempo map)
  duration, durationBeat,
  speed,
  activeNoteIds,                // ноти, що звучать зараз; ноти однакової висоти — окремі id
  activeLayerIds,               // шари, які зараз чутно (з урахуванням mute/solo)
  currentMeasure,               // такт: writtenMeasure / «Такт N» з партитури, інакше з meter; null, якщо метру немає
  loopRange,                    // {start, end, repeat, startBeat, endBeat} | null
  voices,                       // {layerId: {muted, solo, audible}}
  error                         // текст помилки відтворення українською або ''
}
```

`frame()` повертає `{positionSeconds, positionBeat, activeNoteIds, activeLayerIds, currentMeasure}` для поточного кадру.

## 6. Час

- Доля = чверть. `bpm` = чвертей за хвилину. Кілька записів темпу на одній долі: діє останній (W11).
- `contextTime = anchor.context + (score − anchor.score) / speed`.
- Позиція для графіки береться з `outputClock()` (момент, який чути), а не з `performance.now()` чи лічильника кадрів.
- Планувальник: пробудження кожні 40 мс, горизонт 0,35 с (у фоновій вкладці 1,6 с, бо браузер гальмує таймери).

## 7. Гарантії (покрито тестами)

- Одночасні ноти однакової висоти — окремі події й окремі голоси.
- Pause, seek, зміна діапазону, швидкості та партитури скасовують застарілі події.
- Seek усередину витриманої ноти: залишкова тривалість і відповідний зсув семпла.
- Mute/solo не змінюють позицію.
- Зовнішній `audio.stop()` (інший урок, перехід маршрутом) переводить транспорт у `paused` без застарілих подій.
- Нічого не звучить автоматично при відкритті сторінки.
- 35 повних партитур і 24 фрагменти завантажуються, відтворюються, перемотуються й очищаються.

## 8. Обмеження

- Гучність мікшу: `0.6 / √(поліфонія)` плюс м'який лімітер на шині музики. Слухове приймання балансу — за авторкою.
- Під час зміни швидкості витримані ноти перезапускаються з правильного місця (коротке повторне взяття, не безшовне розтягування).
- На паузі `activeNoteIds` порожній (графіка показує позицію без підсвічування).
- Хор, ансамбль і оркестр звучать як фортепіанна адаптація.
