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
const st=C.calcular({...b,modo:'CORTANTE',bw:100,bwMin:100,h:20,d:16,Vsd:10,aslEf:null,nRamos:2});console.log('faixa 100x20 2 ramos: st,max=',st.stMax,'st real~',100-2*4,st.atendimento,st.avisos,'smax',st.sMax,'s',st.sAdotado);
const phi=C.calcular({...b,modo:'CORTANTE',bw:12,bwMin:12,h:40,d:36,Vsd:3,diamEstribo:16});console.log('phi16 em bw=12 (max bw/10=12mm):',phi.atendimento,phi.avisos);
