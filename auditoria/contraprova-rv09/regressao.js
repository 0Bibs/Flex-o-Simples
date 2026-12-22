/* RV08 x RV09 em varredura: onde nada devia mudar, tem de ser identico */
const vm=require('vm'),fs=require('fs');
function carrega(raiz){const c={console};c.globalThis=c;vm.createContext(c);for(const f of ['norma','flexao','verificacao-flexao','cisalhamento','verificacao-cisalhamento'])vm.runInContext(fs.readFileSync(raiz+'/js/'+f+'.js','utf8'),c);return c.FS;}
const A=carrega(process.argv[2]),B=carrega(process.argv[3]);
const num=(o)=>['As','Asl','asCalc','x','y','MRd','Rcc','Rsc','epsC','epsS','asMin','asMax'].map(k=>o[k]);
let n=0,dif=0,muda={};
for(const fck of [20,25,30,35,40])for(const secao of ['RET','T'])for(const h of [20,40,60,100])for(const dh of [.8,.85,.9,.95])for(const Msd of [.1,1,5,15,40,90])for(const tipoAco of ['A','B'])for(const norma of ['2014','2023']){
 const e={norma,fck,fyk:tipoAco==='A'?500:600,tipoAco,gammaC:1.4,gammaS:1.15,gammaF:1.4,secao,bw:20,bf:60,hf:Math.min(8,h/4),d:h*dh,dl:h*(1-dh),Msd,betaXLim:.45,armaduraDupla:true,usarArmaduraMinima:true};
 const a=A.Flexao.dimensionar(e),b=B.Flexao.dimensionar(e);n++;if(JSON.stringify(num(a))!==JSON.stringify(num(b))){dif++;if(dif<6)console.log('DIF',JSON.stringify(e),num(a),num(b));}
 const av=A.Flexao.verificar({...e,As:a.As||1,Asl:a.Asl}),bv=B.Flexao.verificar({...e,As:a.As||1,Asl:a.Asl});n++;if(JSON.stringify(num(av))!==JSON.stringify(num(bv)))dif++;}
let n2=0,d2=0;for(const modo of ['CORTANTE','TORCAO','AMBOS'])for(const [modelo,theta] of [['I',45],['II',45]])for(const fck of [25,40,60])for(const Vsd of [2,20,50])for(const Tsd of [.5,5])for(const s of [6,12]){const e={modo,operacao:'verificar',fck,fyk:500,gammaC:1.4,gammaS:1.15,gammaF:1.4,bw:40,bwMin:40,h:60,d:55,c1:4,modelo,theta,alpha:90,refMin:'bw/2',aslEf:12,Vsd,Tsd,diamEstribo:8,nRamos:2,sAdotado:s};
 const f=(F)=>F.VerificacaoCisalhamento.calcular(e).verificacoes.map(v=>[v.id,v.demanda,v.capacidade,v.situacao]);const a=f(A),b=f(B);n2++;const m=a.some((x,i)=>x[3]!==b[i][3]||[1,2].some(k=>x[k]!==b[i][k]&&Math.abs(x[k]-b[i][k])>1e-9*Math.abs(x[k])));if(m)d2++;}
console.log(`flexao C20-C40, d/h>=0,8: ${n} comparacoes, ${dif} diferentes | cisalhamento theta=45: ${n2} comparacoes, ${d2} diferentes`);
