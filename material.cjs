// Pack CC0 Smooth Concrete Floor by Dimitrios Savva, Poly Haven, into the standalone page.
const {loadImage,createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
async function channel(file,w){
 const c=createCanvas(w,w).getContext('2d')
 c.drawImage(await loadImage('referenzen/'+file+'.jpg'),0,0,w,w)
 const data=c.getImageData(0,0,w,w).data,out=Buffer.alloc(w*w)
 for(let j=0;j<out.length;j++)out[j]=data[4*j+1]
 console.log(file,out.reduce((a,b)=>a+b,0)/out.length)
 return out.toString('base64')
}
Promise.all([channel('floor',1536),channel('rough',1024)]).then(maps=>fs.writeFileSync('concrete.json',JSON.stringify(maps)))
