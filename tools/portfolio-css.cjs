/* Generate the static stylesheet in HTML cascade order. Source files stay editable. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const plan=JSON.parse(fs.readFileSync(path.join(__dirname,'portfolio-css-order.json'),'utf8'));
if(!Array.isArray(plan)||!plan.length||new Set(plan).size!==plan.length||plan.some(f=>!/^[a-z0-9][a-z0-9-]*\.css$/.test(f)))throw Error('Invalid portfolio stylesheet order');
const output=plan.map(file=>{
 const css=fs.readFileSync(path.join(root,'css',file),'utf8');
 // All resources keep their original relative URL base (css/).
 if(/^\s*@(charset|import)\b/im.test(css))throw Error('Resolve prelude imports before bundling: '+file);
 return '/* '+file+' */\n'+css.trimEnd()+'\n';
}).join('\n');
const tag=crypto.createHash('sha256').update(output).digest('hex').slice(0,14);
const target=path.join(root,'css','portfolio.bundle.css'),index=path.join(root,'index.html'),url='css/portfolio.bundle.css?v='+tag;
const html=fs.readFileSync(index,'utf8'),re=/css\/portfolio\.bundle\.css\?v=[\da-z-]+/g;
if((html.match(re)||[]).length!==1)throw Error('Expected exactly one portfolio bundle link');
const rewritten=html.replace(re,url);
if(process.argv.includes('--check')){
 if(!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==output||html!==rewritten)throw Error('Portfolio CSS is stale: node tools/portfolio-css.cjs');
}else{
 fs.writeFileSync(target,output);
 if(html!==rewritten)fs.writeFileSync(index,rewritten);
}
console.log(plan.length+' CSS files → '+url);
