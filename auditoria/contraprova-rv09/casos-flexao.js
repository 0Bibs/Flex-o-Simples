/* Casos de flexao: imprime o resultado do motor em JSON. Uso:
   node casos-flexao.js | python3 flexao.py   (outra pasta do app como 1o argumento) */
const A=require('node:path').resolve(process.argv[2]||require('node:path').join(__dirname,'../..'));for(const f of ['norma','flexao','verificacao-flexao','cisalhamento','verificacao-cisalhamento'])require(A+'/js/'+f+'.js');
const F=globalThis.FS.Flexao;
const base={fck:30,fyk:500,tipoAco:'A',gammaC:1.4,gammaS:1.15,gammaF:1.4,secao:'RET',bw:20,bf:80,hf:10,d:45,dl:4,Msd:3.22,As:0,Asl:0,betaXLim:0.45,armaduraDupla:true,usarArmaduraMinima:true};
const out=[];
function ver(n,o){const e={...base,...o};out.push({caso:n,e,r:F.verificar(e)});}
function dim(n,o){const e={...base,...o};const d=F.dimensionar(e);const v=F.verificar({...e,As:d.As,Asl:d.Asl});d.MRd=v.MRd;out.push({caso:n+' [dim M='+e.Msd+' As='+d.As.toFixed(2)+'/'+d.Asl.toFixed(2)+']',e,r:{...v,As:d.As,Asl:d.Asl}});}
ver('V1 ret As=5',{As:5});ver('V1b sp-01',{bw:100,d:15,dl:5,As:5.0265});
dim('V2 viga padrao',{});dim('V2b dupla',{Msd:25});
ver('V3 dom4',{As:25});ver('V3 C90',{fck:90,As:12,betaXLim:.35});ver('V3 CA60 B',{fyk:600,tipoAco:'B',As:5});
ver('V4 T alma',{secao:'T',As:30,bf:50,hf:8});ver('V4 T mesa',{secao:'T',As:8});ver('C20',{fck:20,As:5});ver('C50',{fck:50,As:12});ver('C45',{fck:45,As:12});
ver('C70',{fck:70,As:15});dim('C70 M=40 bx .45',{fck:70,Msd:40});dim('C70 M=40 bx .35',{fck:70,Msd:40,betaXLim:.35});
dim('bx .70 dupla',{Msd:35,betaXLim:.70});
ver('laje h10 d7',{bw:100,d:7,dl:3,As:3});
console.log(JSON.stringify(out));
