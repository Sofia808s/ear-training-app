export function parseRoute(hash){const [name,id]=(hash||'').replace(/^#/,'').split('/');return ['home','course','knowledge','lesson'].includes(name)?{name,id}:{name:'home'};}
export function routeHash(name,id){return name==='lesson'?`#lesson/${id}`:`#${name}`;}
