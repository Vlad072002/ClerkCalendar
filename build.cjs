const fs = require('fs'), path = require('path'), {Resvg}=require('@resvg/resvg-js')
process.chdir(__dirname)
fs.mkdirSync('docs',{recursive:true})
const read=f=>fs.readFileSync(f,'utf8')
const data=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(f).toString('base64')
const icon=read('icon.svg'),png=n=>new Resvg(icon,{fitTo:{mode:'width',value:n}}).render().asPng()
fs.writeFileSync('docs/ClerkCalendar-icon.png',png(1024))
fs.writeFileSync('docs/ClerkCalendar-icon.svg',icon)
fs.writeFileSync('icon.png',png(128))
const symbols=('house-heart headphones music-2 play pause skip-back skip-forward volume-2 audio-lines scan-qr-code qr-code calendar-days book-open user-round-check droplets bell chevron-down chevron-right chevron-left share-2 plus columns-3 rows-3 calendar-range calendar-check grid-2x2 list list-filter check lock-keyhole calendar-plus clock-3 map-pin copy x trash-2 pencil user-round search users calendar check-check check-circle-2 circle-check download settings-2 shield-check bell-ring sun-medium rotate-ccw ellipsis info triangle-alert clipboard-list cloud-off type moon mail file-text sparkles circle-help panel-top close printer book-marked list-checks calendar-clock').split(' ').filter(n=>fs.existsSync('node_modules/lucide-static/icons/'+n+'.svg')).map(n=>'<symbol id="i-'+n+'" viewBox="0 0 24 24">'+read('node_modules/lucide-static/icons/'+n+'.svg').split(/<svg[^>]*>/)[1].split('</svg>')[0]+'</symbol>').join('')
function font(n){return data('node_modules/@fontsource-variable/'+n+'/files/'+n+'-latin-wght-normal.woff2','font/woff2')}
const licenses=['lucide-static','@fontsource-variable/plus-jakarta-sans','@fontsource-variable/dm-sans'].map(n=>read('node_modules/'+n+'/LICENSE')).join('\n\n')
const style=(read('style.css')+'\n'+read('tones.css')).replaceAll('@bodyfont',font('dm-sans')).replaceAll('@titlefont',font('plus-jakarta-sans')).replaceAll('@scene',data('chapel.svg','image/svg+xml'))
const qrBundle=require('esbuild').buildSync({stdin:{contents:"import encode from 'qrcode-generator';import decode from 'jsqr';import {deflateSync,inflateSync,strFromU8,strToU8} from 'fflate';window.QR={encode,decode,deflateSync,inflateSync,strFromU8,strToU8}",resolveDir:__dirname},bundle:true,minify:true,write:false,platform:'browser',target:'es2019'}).outputFiles[0].text
const thirdParty=read('node_modules/jsqr/LICENSE')+'\n'+read('node_modules/fflate/LICENSE')+'\nQR Code Generator Copyright (c) 2009 Kazuhiko Arase. MIT license.\n'+read('node_modules/fflate/LICENSE').split('Permission is hereby')[1]?.replace(/^/,'Permission is hereby')
const meter=JSON.parse(read('tones/meter.json'))
const sources=Object.fromEntries(Object.keys(meter).map(id=>[id,data('tones/'+id+'.mp3','audio/mpeg')]))
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#684be3"><meta name="description" content="Organize Ward 6 activities, plan sacrament meetings, and follow up on callings and baptisms.">
<title>ClerkCalendar · Ward 6</title>
<link rel="icon" href="${data('icon.svg','image/svg+xml')}">
<link rel="apple-touch-icon" href="${data('icon.png','image/png')}">
<style>${style}</style></head>
<body>
<svg aria-hidden="true" width="0" height="0" style="position:absolute;overflow:hidden">${symbols}</svg>
<header id="top"></header><main></main><footer></footer>
<dialog id="dialog" aria-labelledby="dialogTitle"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<script>${qrBundle}</script><script>const logo=${JSON.stringify(icon)};const meter=${JSON.stringify(meter)},soundFiles=${JSON.stringify(sources)};\n${read('app.js').replace('/* TONE_PLAYER */',()=>read('tones.js'))}</script>
<!-- ${(licenses+thirdParty).replaceAll('--','—')} -->
</body></html>`
fs.writeFileSync('docs/index.html',html)
if(process.argv.includes('--review')){
 const review=html.replace("const key='clerkcalendar.ward6.v1'","const key='clerkcalendar.review.v1'").replace('<title>ClerkCalendar · Ward 6','<title>ClerkCalendar · Sound preview').replace('</body>','<script>soundPanel()</script></body>')
 fs.writeFileSync('ClerkCalendar-Preview.html',review)
}
if(process.argv.includes('--android')){
 // Keeping assets at the top level avoids Windows path separators in the APK.
 fs.mkdirSync('android/packed',{recursive:true})
 fs.writeFileSync('android/packed/index.html',html.replace('soundFiles='+JSON.stringify(sources),'soundFiles={}'))
 for(const id of Object.keys(meter))fs.copyFileSync('tones/'+id+'.mp3','android/packed/tone_'+id+'.mp3')
}

console.log('Built',html.length,'characters')
