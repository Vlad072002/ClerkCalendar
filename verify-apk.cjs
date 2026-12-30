// Check the original ZIP paths before any host OS path normalization.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {unzipSync}=require('fflate')
process.chdir(__dirname)
const tones=Object.keys(require('./tones/meter.json'))
const files=unzipSync(fs.readFileSync('android/signed.apk'),{filter: entry=>{
 if(!entry.name.startsWith('assets/'))return false
 if(entry.name.endsWith('.mp3'))assert.equal(entry.compression,0,'Alarm audio must allow openFd')
 return true
}})
assert.deepEqual(Object.keys(files).sort(),['assets/index.html', ...tones.map(id=>'assets/tone_'+id+'.mp3')].sort())
for(const id of tones){
 const src=fs.readFileSync('tones/'+id+'.mp3')
 assert(src.equals(files['assets/tone_'+id+'.mp3']),id+' changed during packaging')
}
assert(fs.readFileSync('android/packed/index.html').equals(files['assets/index.html']))
console.log('Checked Android asset paths, HTML and',tones.length,'uncompressed alarm sounds')
