'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const digest=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,32)
fs.mkdirSync('dist/r',{recursive:true})
for(const name of ['index.html','open.js','robots.txt'])fs.copyFileSync('static/'+name,'dist/'+name)
const book=fs.readFileSync('book.bin'),root=digest(book)
assert(fs.readFileSync('dist/open.js','utf8').includes("chapter='"+root+"'"))
fs.writeFileSync('dist/r/'+root+'.bin',book)
const media=Buffer.concat(fs.readdirSync('parts').filter(n=>/^part-[0-9]{4}\.bin$/.test(n)).sort().map(n=>fs.readFileSync('parts/'+n)))
const seen=new Set()
let pos=0
while(pos<media.length){
 const size=media.readUInt32BE(pos);pos+=4
 assert(size>28&&pos+size<=media.length)
 const blob=media.subarray(pos,pos+size),uid=digest(blob)
 pos+=size
 assert(!seen.has(uid))
 seen.add(uid)
 fs.writeFileSync('dist/r/'+uid+'.bin',blob)
}
assert.equal(pos,media.length)
assert.equal(seen.size,479)
console.log('Ready: 1 encrypted catalog and '+seen.size+' encrypted images.')
