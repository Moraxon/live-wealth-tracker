const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const start=html.indexOf('function next('), end=html.indexOf('function field(');
assert.ok(start>=0 && end>start);
const ctx=vm.createContext({});
vm.runInContext('const DAY=86400000;'+html.slice(start,end),ctx);
const calc=ctx.calc;
const date=(y,m,d)=>+new Date(y,m-1,d);
const a={name:'Test',balance:10000,start:date(2025,1,1),rate:5,frequency:'direct',day:1,time:'00:00',basis:'365',compound:'no',cap:0,round:'exact',type:'nominal',events:[]};
const endYear=date(2026,1,1);
let count=0;
function near(label,actual,expected,tol=1e-7){assert.ok(Math.abs(actual-expected)<=tol,label+': '+actual+' expected '+expected);count++;console.log('PASS '+label)}
near('simple annual',calc(a,endYear).earned,500);
near('one second',calc(a,a.start+1000).earned,500/31536000,1e-12);
near('continuous nominal',calc({...a,compound:'yes'},endYear).earned,10000*Math.expm1(.05));
near('continuous cap',calc({...a,compound:'yes',cap:10000},endYear).earned,500);
near('daily effective',calc({...a,compound:'yes',frequency:'daily',type:'effective'},endYear).earned,500);
near('deposit',calc({...a,events:[{kind:'cash',amount:1000,date:date(2025,7,1)}]},endYear).earned,500+50*184/365);
near('withdrawal',calc({...a,events:[{kind:'cash',amount:-1000,date:date(2025,7,1)}]},endYear).earned,500-50*184/365);
near('rate change',calc({...a,events:[{kind:'rate',amount:4,date:date(2025,7,1)}]},endYear).earned,500-100*184/365);
near('leap year',calc({...a,start:date(2024,1,1),basis:'actual'},date(2025,1,1)).earned,500);
near('spring DST',calc({...a,start:date(2025,3,30)},date(2025,3,31)).earned,500/365);
near('autumn DST',calc({...a,start:date(2025,10,26)},date(2025,10,27)).earned,500/365);
for(const round of ['floor','nearest','exact']){const x=calc({...a,frequency:'daily',round},endYear);near('payout conservation '+round,x.cash+x.pending,10500)}
assert.equal(ctx.validHistory({...a,events:[{kind:'cash',amount:-20000,date:date(2025,7,1)}]}),false);count++;
console.log(count+' checks passed');
