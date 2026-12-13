const fs=require('fs'),svg=fs.readFileSync('referenzen/logo.svg','utf8')
const data=[]
for(const [tag] of svg.matchAll(/<(?:polygon|path|rect)\s[^>]+>/g)){
 const attr=k=>tag.match(new RegExp('\\s'+k+'="([^"]+)"'))?.[1]
 if(attr('fill')==='#FFF000')continue
 data.push([attr('fill')||'#101010',attr('d')||(attr('points')?'M'+attr('points').trim()+'Z':'M'+attr('x')+' '+attr('y')+'h'+attr('width')+'v'+attr('height')+'h-'+attr('width')+'Z')])
}
fs.writeFileSync('logo.json',JSON.stringify(data))
