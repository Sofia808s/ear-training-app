export function parseRoute(hash){const [name,id]=(hash||'').replace(/^#/,'').split('/');return ['home','course','knowledge','lesson','practice','lab','profile','onboarding','play','events','world'].includes(name)?{name,id}:{name:'home'};}
export function routeHash(name,id){return (['lesson','practice','profile','world','course'].includes(name)&&id)?`#${name}/${id}`:`#${name}`;}
