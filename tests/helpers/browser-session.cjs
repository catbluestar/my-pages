const fs=require('node:fs'),path=require('node:path'),http=require('node:http');const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
exports.open=async function(options={}){
 let server;const root=process.cwd();let url=process.env.GENESIS_TEST_URL;
 if(!url){server=http.createServer((req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port}
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})}),context=await browser.newContext({viewport:options.viewport||{width:1440,height:1050}}),page=await context.newPage(),errors=[],httpErrors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&/\.(js|css|png)(\?|$)/.test(r.url()))httpErrors.push({url:r.url(),status:r.status()})});
 if(Number.isSafeInteger(options.seed))await page.addInitScript(seed=>{let state=seed>>>0;Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)},options.seed);
 await page.goto(url,{waitUntil:'networkidle'});await page.waitForFunction(()=>typeof assets!=='undefined'&&assets.audit().loading===0);
 return {browser,page,url,errors,httpErrors,async close(){await browser.close();if(server)await new Promise(r=>server.close(r))}};
};
