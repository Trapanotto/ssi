const fs=require('fs')
const code=require('esbuild').buildSync({entryPoints:['warehouse.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
const credit='<!-- Character data: MakeHuman / MPFB, CC0 assets distributed by VRM Avatar Maker\nhttps://github.com/ffunch/vrm-avatar-maker/tree/1435345c66da752e0e7a3b6cbae2c09bb1766c98\nTextures: ambientCG (CC0) Cardboard004 / Metal009 / Metal049B\nPoly Haven (CC0): Plywood by Rob Tuytel, Lot 02 by Philip Modin, Hangar Concrete Floor, Clean Asphalt and Smooth Concrete Floor by Dimitrios Savva\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'-->'
const html=fs.readFileSync('shell.html','utf8').replace('/*JS*/',()=>code).replace('</html>',credit+'</html>')
if(html.match(/<\/script/gi).length!==1||Array.from({length:14},(_,i)=>'dest'+i).concat(['rma','apron','sound','wrap','shipping']).some(id=>!html.includes('id="'+id+'"')))throw Error('incomplete HTML')
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('index.html',html)
console.log('Bundle OK')
