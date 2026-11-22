// Export the manifest's concrete ChatGPT PNG delivery contract for validation.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),context={window:{}};vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root,'assets/manifest.js'),'utf8'),context);
const files=context.window.GENESIS_ART_FILES;
fs.writeFileSync(path.join(root,'assets/art-specs.json'),JSON.stringify({version:1,files},null,2)+'\n');
console.log(JSON.stringify({files:files.length,batches:files.reduce((a,f)=>(a[f.batch]=(a[f.batch]||0)+1,a),{})}));
