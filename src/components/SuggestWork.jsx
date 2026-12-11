import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {sendSuggestion, flushSuggestions} from '../music/suggestions.js';

/** «Не знайшли пісню?»: a compact dialog; the suggestion goes to the author (Formspree), offline it waits on the device. */
export default function SuggestWork() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [state, setState] = useState('form'); // form | sending | sent | saved
  const [error, setError] = useState('');
  const first = useRef(null);
  const opener = useRef(null);

  // Suggestions kept offline are sent as soon as the browser is back online.
  useEffect(() => {
    flushSuggestions().catch(() => {});
    const online = () => flushSuggestions().catch(() => {});
    globalThis.addEventListener('online', online);
    return () => globalThis.removeEventListener('online', online);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    first.current?.focus();
    const onKey = e => { if (e.key === 'Escape') close(); };
    globalThis.addEventListener('keydown', onKey);
    return () => globalThis.removeEventListener('keydown', onKey);
  }, [open]);

  function close() {
    setOpen(false);
    setState('form'); setTitle(''); setAuthor(''); setError('');
    opener.current?.focus();
  }
  async function submit(event) {
    event.preventDefault();
    if (state === 'sending') return;
    if (!title.trim()) { setError('Напиши назву твору.'); return; }
    setError('');
    setState('sending');
    const result = await sendSuggestion({title, author});
    if (!result.ok) { setState('form'); setError('Не вдалося зберегти пропозицію на цьому пристрої.'); return; }
    setState(result.sent ? 'sent' : 'saved');
  }

  return <>
    <button type="button" ref={opener} className="suggest-work-button" onClick={() => setOpen(true)}>Не знайшли пісню? Запропонувати твір</button>
    {open && createPortal(<div className="suggest-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="suggest-dialog" role="dialog" aria-modal="true" aria-labelledby="suggest-title">
        {state === 'form' || state === 'sending'
          ? <form onSubmit={submit} noValidate aria-busy={state === 'sending'}>
              <h2 id="suggest-title">Запропонувати твір</h2>
              <p>Напиши, яку музику хочеш знайти в бібліотеці. Пропозицію отримає авторка проєкту.</p>
              <label>Назва твору<input ref={first} value={title} onChange={e => setTitle(e.target.value)} maxLength={120} autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? 'suggest-error' : undefined}/></label>
              <label>Автор / виконавець<input value={author} onChange={e => setAuthor(e.target.value)} maxLength={120} autoComplete="off"/></label>
              {error && <p id="suggest-error" className="suggest-error" role="alert">{error}</p>}
              <div className="suggest-actions"><button type="button" className="secondary" onClick={close}>Скасувати</button><button type="submit" className="primary" disabled={state === 'sending'}>{state === 'sending' ? 'Надсилаємо…' : 'Надіслати'}</button></div>
            </form>
          : <div role="status">
              <h2 id="suggest-title">Дякуємо!</h2>
              <p>{state === 'sent' ? 'Вашу пропозицію надіслано авторці проєкту.' : 'Зараз немає зв’язку з інтернетом. Пропозицію збережено на цьому пристрої, її буде надіслано авторці, щойно з’явиться зв’язок.'}</p>
              <div className="suggest-actions"><button type="button" className="primary" ref={first} onClick={close}>Добре</button></div>
            </div>}
      </div>
    </div>, document.body)}
  </>;
}
