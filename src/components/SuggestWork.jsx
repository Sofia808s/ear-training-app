import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {addSuggestion} from '../music/suggestions.js';

/** «Не знайшли пісню?»: a compact dialog; the suggestion is saved on this device only. */
export default function SuggestWork() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [state, setState] = useState('form'); // form | sent
  const [error, setError] = useState('');
  const first = useRef(null);
  const opener = useRef(null);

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
  function submit(event) {
    event.preventDefault();
    const result = addSuggestion({title, author});
    if (!result.ok) { setError(result.reason === 'title' ? 'Напиши назву твору.' : 'Не вдалося зберегти пропозицію на цьому пристрої.'); return; }
    setError('');
    setState('sent');
  }

  return <>
    <button type="button" ref={opener} className="suggest-work-button" onClick={() => setOpen(true)}>Не знайшли пісню? Запропонувати твір</button>
    {open && createPortal(<div className="suggest-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="suggest-dialog" role="dialog" aria-modal="true" aria-labelledby="suggest-title">
        {state === 'form'
          ? <form onSubmit={submit} noValidate>
              <h2 id="suggest-title">Запропонувати твір</h2>
              <p>Напиши, яку музику ти хотів би чи хотіла знайти. Пропозиція збережеться на цьому пристрої.</p>
              <label>Назва твору<input ref={first} value={title} onChange={e => setTitle(e.target.value)} maxLength={120} autoComplete="off" aria-invalid={Boolean(error)} aria-describedby={error ? 'suggest-error' : undefined}/></label>
              <label>Автор / виконавець<input value={author} onChange={e => setAuthor(e.target.value)} maxLength={120} autoComplete="off"/></label>
              {error && <p id="suggest-error" className="suggest-error" role="alert">{error}</p>}
              <div className="suggest-actions"><button type="button" className="secondary" onClick={close}>Скасувати</button><button type="submit" className="primary">Надіслати</button></div>
            </form>
          : <div role="status">
              <h2 id="suggest-title">Дякуємо!</h2>
              <p>Пропозицію збережено. Ми врахуємо її, коли поповнюватимемо бібліотеку.</p>
              <div className="suggest-actions"><button type="button" className="primary" ref={first} onClick={close}>Добре</button></div>
            </div>}
      </div>
    </div>, document.body)}
  </>;
}
