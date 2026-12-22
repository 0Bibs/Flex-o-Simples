/* Contraprova de cortante e torcao pela trelica espacial. Uso: node cisalhamento.js */
const A=require('node:path').resolve(process.argv[2]||require('node:path').join(__dirname,'../..'));for(const f of ['norma','flexao','verificacao-flexao','cisalhamento','verificacao-cisalhamento'])require(A+'/js/'+f+'.js');
const C=globalThis.FS.VerificacaoCisalhamento;
const b={modo:'AMBOS',operacao:'dimensionar',fck:30,fyk:500,gammaC:1.4,gammaS:1.15,gammaF:1.4,bw:40,bwMin:40,h:50,d:45,c1:5,modelo:'I',theta:45,alpha:90,refMin:'bw2',aslEf:0,Vsd:7,Tsd:5,diamEstribo:10,nRamos:2};
const cot=t=>1/Math.tan(t*Math.PI/180);
for(const o of [{},{modelo:'II',theta:45},{modelo:'II',theta:38},{modelo:'II',theta:30}]){const e={...b,...o};const r=C.calcular(e),T=r.torcao,th=e.modelo==='I'?45:e.theta;
 // independente: q=T/2Ae ; forca longitudinal por cm = q*cot(theta)
 const Ae=(40-T.he)*(50-T.he),ue=2*(40-T.he+50-T.he),q=e.Tsd*1000/(2*Ae);
 console.log(`mod ${e.modelo} θ=${th} he=${T.he.toFixed(2)} (A/u=${(2000/180).toFixed(2)}) | A90 tool=${T.a90M.toFixed(3)} ind=${(q/43.478/cot(th)*100).toFixed(3)} | Asl/ue tool=${T.aslM.toFixed(3)} ind=${(q*cot(th)/43.478*100).toFixed(3)} razao=${(T.asl/(q*cot(th)/43.478)).toFixed(3)} | TRd2 tool=${T.TRd2Tfm.toFixed(3)} ind=${(.5*(1-30/250)*3/1.4*Ae*T.he*Math.sin(2*th*Math.PI/180)/1000).toFixed(3)}| VRd2=${r.cortante.VRd2Tf.toFixed(2)}`);}
// minimos somados
const m=C.calcular({...b,Vsd:1,Tsd:.1});console.log('minimos V+T: demanda por ramo',m.demandaPorRamoM.toFixed(3),'; minimo unico por ramo',(m.rhoMin*40/2*100).toFixed(3));
// he com A/u<2c1
const g=C.calcular({...b,bw:14,bwMin:14,h:40,d:36,c1:3.4});console.log('viga 14x40 c1=3.4: he=',g.torcao.he,'A/u=',(14*40/108).toFixed(2),g.atendimento,g.avisos);
// smax T alto e st
const s=C.calcular({...b,modo:'TORCAO',Tsd:7.5});console.log('T/TRd2=',(s.torcao.biela).toFixed(2),'smax=',s.sMax);
// detalhamento do estribo (RV10): posicao dos ramos montada um a um, sem usar a formula do programa
const pos=(bw,c1,ot,n)=>{const x0=c1-1-ot/20,x1=bw-x0;return Array.from({length:n},(_,i)=>x0+(x1-x0)*i/(n-1));};
const maior=p=>Math.max(...p.slice(1).map((x,i)=>x-p[i]));
for(const [bw,h,d,c1,V,ot,n] of [[100,20,16,2.5,10,6.3,2],[100,20,16,2.5,10,6.3,7],[100,20,16,2.5,10,6.3,8],[40,80,75,3.5,40,8,2],[40,80,75,3.5,80,8,2],[40,80,75,3.5,80,8,3]]){
 const r=C.calcular({...b,modo:'CORTANTE',bw,bwMin:bw,h,d,c1,Vsd:V,diamEstribo:ot,nRamos:n,aslEf:null});
 const VR=.27*(1-30/250)*3/1.4*bw*d/10,lim=V<=.2*VR?Math.min(d,80):Math.min(.6*d,35),s=maior(pos(bw,c1,ot,n)),v=r.verificacoes.find(k=>k.id==='ramos');
 console.log(`ramos ${bw}x${h} n=${n} V/VRd2=${(V/VR).toFixed(2)} | st tool=${r.stRamos.toFixed(3)} ind=${s.toFixed(3)} | st,max tool=${r.stMax.toFixed(2)} ind=${lim.toFixed(2)} | ${v.situacao} ind=${s<=lim?'ATENDE':'NÃO ATENDE'}`);}
const phi=C.calcular({...b,modo:'CORTANTE',bw:12,bwMin:12,h:40,d:36,c1:2.5,Vsd:3,diamEstribo:16});console.log('phi16 em bw=12 (max bw/10=12mm):',phi.atendimento);
