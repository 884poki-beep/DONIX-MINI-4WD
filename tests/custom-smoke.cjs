const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elem={addEventListener(){},textContent:'',innerHTML:'',classList:{add(){},remove(){}}};
const context=vm.createContext({document:{getElementById(){return elem},addEventListener(){}},window:{},console,setTimeout,clearTimeout});
for(const file of ['core.js','custom.js'])vm.runInContext(fs.readFileSync('app/src/main/assets/'+file,'utf8'),context,{filename:file});
vm.runInContext(`
 customData();
 if(data.partCatalog.length<15)throw Error('default catalog');
 let c=data.cars[0],other=data.cars[1],id='stock_front';
 data.partOwned[id]=2;
 let before=stats(c)[3];
 c.attachments.push({id:'a_test',partId:id,visible:true});
 if(freeCount(id)!==1)throw Error('available stock');
 if(stats(c)[3]<=before)throw Error('performance bonus');
 other.attachments.push({id:'a_test2',partId:id,visible:true});
 if(freeCount(id)!==0)throw Error('cross-machine inventory');
 let working={attachments:[]};
 if(freeCount(id,c.id,working)!==1)throw Error('working detach stock');
 c.customImage='data:image/png;base64,example';
 if(machineSprite(c)!==c.customImage)throw Error('race sprite');
 let restored=JSON.parse(JSON.stringify(data));
 if(restored.cars[0].attachments[0].partId!==id)throw Error('backup persistence');
 if(slotLimit('front')!==2||slotLimit('wheel')!==4)throw Error('slot limits');
 data=initial();customData();let coins=data.coins;
 gacha=()=>{};save=()=>{};toast=()=>{};
 drawGacha(10);
 if(Object.values(data.partOwned).reduce((a,b)=>a+b,0)!==10||data.coins!==coins-1300)throw Error('gacha accounting');
 if(data.gachaHistory.length!==1||data.gachaHistory[0].items.length!==10||data.gachaHistory[0].cost!==1300)throw Error('persistent gacha history');
 let original=JSON.parse(JSON.stringify(data));
 let resetCar=data.cars[0];
 resetCar.img='data:image/png;base64,original';
 resetCar.music='data:audio/mpeg;base64,music';
 resetCar.series='Test series'; resetCar.level=8; resetCar.xp=44; resetCar.wins=5; resetCar.races=10;
 resetCar.parts.motor=3; resetCar.attachments=[{partId:'stock_front'}]; resetCar.paintLayers=[{color:'#123456'}]; resetCar.customImage='composite';
 data.records=[{rank:1}];data.trophies=2;data.custom=[{name:'Test course'}];
 const backupCopy=JSON.parse(JSON.stringify(data));
 if(backupCopy.cars[0].customImage!=='composite'||backupCopy.cars[0].music!==resetCar.music||backupCopy.gachaHistory.length!==1||backupCopy.cars[0].paintLayers.length!==1)throw Error('full backup snapshot');
 applyProgressReset(data,['records']);
 if(resetCar.wins||resetCar.races||data.records.length||data.trophies||resetCar.level!==8)throw Error('records reset isolation');
 applyProgressReset(data,['history']);
 if(data.gachaHistory.length||JSON.stringify(data.partOwned)!==JSON.stringify(original.partOwned))throw Error('history reset isolation');
 applyProgressReset(data,['levels']);
 if(resetCar.level!==1||resetCar.xp||resetCar.parts.motor||!resetCar.customImage||!resetCar.attachments.length)throw Error('level reset isolation');
 applyProgressReset(data,['inventory','points']);
 if(Object.keys(data.partOwned).length||resetCar.attachments.length||resetCar.paintLayers.length||resetCar.customImage||data.coins!==2500)throw Error('inventory reset');
 if(resetCar.img!==backupCopy.cars[0].img||resetCar.music!==backupCopy.cars[0].music||resetCar.series!=='Test series'||data.partCatalog.length!==backupCopy.partCatalog.length||data.custom[0].name!=='Test course')throw Error('registration must survive reset');
 console.log('Custom garage, gacha history, backup snapshot and independent reset checks passed');
`,context);

const raceSource=fs.readFileSync('app/src/main/assets/race.js','utf8').replace(/\binit\(\);\s*$/,'');
vm.runInContext(raceSource,context,{filename:'race.js'});
vm.runInContext(`
 for(let i=0;i<30;i++){
   let tr=course(i);
   if(!Number.isFinite(tr.total)||tr.total<=0)throw Error('invalid course '+i);
   for(let p of tr.pts){if(p[0]<83.9||p[0]>W-83.9||p[1]<83.9||p[1]>H-83.9)throw Error('track bounds '+i)}
   for(let mode of [0,1,2,3,4]){
      let racers=Array.from({length:5},(_,j)=>({c:{scale:j===2?180:100,angle:j===3?90:0},d:mode===0?-Math.floor(j/2)*22-1:tr.total*mode/5,lane:raceLane(j,5),me:j===0}));
      let metrics=racers.map(m=>spriteSize(m.c,60,100));
      let layout=layoutRaceSprites({tr,racers},metrics);
      if(layout.length!==5)throw Error('missing racer '+i);
      for(let a=0;a<layout.length;a++){let p=layout[a];if(!Number.isFinite(p.x)||p.x<0||p.x>W||p.y<0||p.y>H)throw Error('sprite outside track '+i);let expected=pointAt(tr,racers[a].d,racers[a].lane);if(Math.hypot(p.x-expected.x,p.y-expected.y)>1e-7||p.offset!==0)throw Error('unexpected sprite displacement '+i);if(p.w!==metrics[a].w||p.h!==metrics[a].h||!Number.isFinite(p.rot))throw Error('unstable sprite size or heading '+i)}
   }
 }
 if(raceLane(4,5)-raceLane(0,5)!==120)throw Error('lane spacing');
 console.log('30 circuit bounds and 150 fixed-lane sprite positioning scenarios passed');
`,context);

vm.runInContext(`
 if(!isSoloMode('solo')||!isSoloMode('time')||isSoloMode('normal'))throw Error('solo mode');
 let pointsBefore=data.coins,solo={laps:3,paidLaps:0,lapReward:0};
 if(creditSoloLaps(solo,1)!==50||creditSoloLaps(solo,1)!==0||creditSoloLaps(solo,3)!==100||creditSoloLaps(solo,8)!==0)throw Error('solo rewards');
 if(data.coins!==pointsBefore+150||solo.lapReward!==150||solo.paidLaps!==3)throw Error('solo reward accounting');
 console.log('Solo lap rewards and duplicate payment protection passed');
`,context);
