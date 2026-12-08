export function parseRoute(hash){const [name,id]=(hash||'').replace(/^#/,'').split('/');return ['home','course','knowledge','lesson','practice','lab','profile','onboarding','play','events','world','explore','festival','settings'].includes(name)?{name,id:id&&decodeURIComponent(id)}:{name:'home'};}
export function routeHash(name,id){return (['lesson','practice','profile','world','course','explore'].includes(name)&&id)?`#${name}/${encodeURIComponent(id)}`:`#${name}`;}

// Retired entry points now live inside «Відкриття» or the profile. Old links keep working.
const WORLD_TABS = ['knowledge', 'stories', 'studio'];
export function canonicalRoute(route) {
  const {name, id} = route || {};
  if (name === 'world') return {name: 'explore', id: WORLD_TABS.includes(id) ? id : 'knowledge'};
  if (name === 'knowledge') return {name: 'explore', id: 'knowledge'};
  if (name === 'lab') return {name: 'explore', id: 'studio'};
  if (name === 'play') return {name: 'explore', id: 'trainer'};
  if (name === 'settings') return {name: 'profile', id: 'settings'};
  if (name === 'events') return {name: 'festival', id: undefined};
  return route;
}
