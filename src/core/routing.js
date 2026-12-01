export function parseRoute(hash){const [name,id]=(hash||'').replace(/^#/,'').split('/');return ['home','course','knowledge','lesson','practice','lab'].includes(name)?{name,id}:{name:'home'};}
export function routeHash(name,id){return name==='lesson'?`#lesson/${id}`:`#${name}`;}
