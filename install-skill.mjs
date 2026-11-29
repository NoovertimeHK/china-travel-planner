import {cpSync,existsSync,mkdirSync,renameSync,rmSync,readFileSync,readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,join,resolve,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const args=process.argv.slice(2),flags={};
try{
 if(args.includes('--help')){
  console.log('node install-skill.mjs --agent codex|claude-code [--dest INSTALL_PARENT_DIRECTORY]\nNode.js >=18; installs only bundled local skill files. Existing skills are preserved.');
 }else{
  for(let i=0;i<args.length;i+=2){if(!['--agent','--dest'].includes(args[i])||!args[i+1]||Object.hasOwn(flags,args[i]))throw new Error('参数格式错误，使用 --help');flags[args[i]]=args[i+1];}
  if(!['codex','claude-code'].includes(flags['--agent']))throw new Error('请选择 --agent codex 或 --agent claude-code');
  const parent=resolve(flags['--dest']||join(homedir(),flags['--agent']==='codex'?'.agents':'.claude','skills'));
  const target=join(parent,'travel-perks'),source=join(root,'skills','travel-perks');
  if(existsSync(target))throw new Error('安装位置已有 travel-perks，未覆盖：'+target);
  for(const name of ['SKILL.md','COMMANDS.md','perks.mjs','catalog.json','matcher.mjs','ledger.mjs','onboarding.mjs','travel-scope.mjs'])if(!existsSync(join(source,name)))throw new Error('安装包不完整，缺少 '+name);
  JSON.parse(readFileSync(join(source,'catalog.json'),'utf8'));
  mkdirSync(parent,{recursive:true});
  const staging=join(parent,'.travel-perks-install-'+randomUUID());
  try{
   cpSync(source,staging,{recursive:true,errorOnExist:true,force:false,filter:path=>!['node_modules','__pycache__'].includes(path.split(/[\\/]/).at(-1))});
   if(existsSync(target))throw new Error('安装位置刚被另一操作占用，未覆盖');
   renameSync(staging,target);
  }finally{
   const child=relative(parent,staging);
   if(child&&!child.startsWith('..')&&!isAbsolute(child)&&existsSync(staging))rmSync(staging,{recursive:true});
  }
  console.log(JSON.stringify({ok:true,agent:flags['--agent'],installed:target,files:readdirSync(target),next:'下一轮对话使用 travel-perks；若未识别，重启你的AI助手。个人档案默认保存在 ~/.travel-perks/profile.json。'},null,2));
 }
}catch(e){console.error(JSON.stringify({ok:false,message:e.message}));process.exitCode=1;}
