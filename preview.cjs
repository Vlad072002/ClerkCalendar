const http=require('http'),fs=require('fs');
http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fs.readFileSync(__dirname+'/docs/index.html'))}).listen(5148,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:5148/'))
