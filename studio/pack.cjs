// Embed unchanged CC0 JPEG texture maps so the hall can also open from file://.
const fs=require('node:fs'), path=require('node:path')
const files={
 metal:'Metal009_1K-JPG_NormalGL', grain:'Metal049B_1K-JPG_Roughness', brushed:'Metal049B_1K-JPG_NormalGL',
 board:'Cardboard004_1K-JPG_NormalGL',fibre:'Cardboard004_1K-JPG_Color',
 timber:'plywood_Diffuse',wood:'plywood_nor_gl', yard:'clean_asphalt_Diffuse',track:'clean_asphalt_nor_gl',
 floor:'hangar_concrete_floor_Diffuse',bump:'hangar_concrete_floor_nor_gl'
}
const pack=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,fs.readFileSync(path.join(__dirname,'surfaces',v+'.jpg')).toString('base64')]))
pack.sky=fs.readFileSync(path.join(__dirname,'surfaces','lot_02.hdr')).toString('base64')
fs.writeFileSync(path.join(__dirname,'pbr.json'),JSON.stringify(pack))
