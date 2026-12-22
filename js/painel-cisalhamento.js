(function(root){
  'use strict';var FS=root.FS=root.FS||{},ultimo=null,opAtual={},errosAtuais=[];
  var FONTE='Arial Narrow,Liberation Sans Narrow,Nimbus Sans Narrow,Arial,sans-serif';
  var C={text:'#000000',muted:'#595959',line:'#808080',head:'#E9ECEF',blue:'#245E91',ok:'#1F6F46',bad:'#B42318',wait:'#855A00'};
  function esc(x){return String(x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c];});}
  function fmt(v){if(v===null||!Number.isFinite(v))return v===Infinity?'∞':'—';if(v!==0&&Math.abs(v)<.005)return v.toExponential(2).replace('.',',');return v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});}
  function sym(t,f){return esc(t).replace(/\b(VSd|VSk|VRd2|VRd3|TSd|TSk|TRd2|TRd3|TRd4|Asw|Asl|A90|fck|fyk|fywd|bw|he|Ae|ue)\b/g,function(k){var z=/^(VRd|TRd)/.test(k)?1:k==='A90'?1:/^[VT]/.test(k)?1:1;return k.slice(0,z)+'<tspan font-size="'+(f*.74)+'" baseline-shift="'+(-f*.18)+'">'+k.slice(z)+'</tspan>';});}
  function txt(x,y,t,f,color,attr){f=f||18.5;return '<text x="'+x+'" y="'+y+'" font-size="'+f+'" fill="'+(color||C.text)+'" '+(attr||'')+'>'+sym(t,f)+'</text>';}
  function line(x,y,xx,yy,color){return '<line x1="'+x+'" y1="'+y+'" x2="'+xx+'" y2="'+yy+'" stroke="'+(color||C.line)+'" stroke-width="1.3"/>';}
  function rect(x,y,w,h,fill){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(fill||'white')+'" stroke="'+C.line+'"/>';}
  function wrap(t,w,f){var words=String(t).split(/\s+/),lines=[],s='';words.forEach(function(word){if((s+' '+word).length*f*.52>w&&s){lines.push(s);s=word;}else s+=(s?' ':'')+word;});if(s)lines.push(s);return lines;}
  function note(t,w,f,color){f=f||18.5;var a=wrap(t,w-24,f);return {svg:a.map(function(z,i){return txt(12,f+6+i*f*1.42,z,f,color);}).join(''),h:a.length*f*1.42+10};}
  function stack(parts){var y=0,s='';parts.forEach(function(p){s+='<g transform="translate(0 '+y+')">'+p.svg+'</g>';y+=p.h;});return {svg:s,h:y};}
  function fields(rows,w,cols){var f=18.5,cw=(w-24)/(cols||2),s='',y=8;cols=cols||2;for(var i=0;i<rows.length;i+=cols){var lines=rows.slice(i,i+cols).map(function(a){return wrap(a[0]+' = '+a[1],cw-12,f);}),height=0;lines.forEach(function(parts,j){parts.forEach(function(t,k){s+=txt(12+j*cw,y+f+k*24,t,f);});height=Math.max(height,parts.length*24);});y+=height+9;}return {svg:s,h:y};}
  function val(v,type,op){if(v===null||!Number.isFinite(v))return fmt(v);var factor=op.unidade==='kgf'?1000:op.unidade==='kn'?10:1;return fmt(v*factor)+(type==='forca'||type==='momentoV'?(op.unidade==='kgf'?' kgf':op.unidade==='kn'?' kN':' tf'):(op.unidade==='kgf'?' kgf·m':op.unidade==='kn'?' kN·m':' tf·m'));}
  function modelo(r,w){
    var x=66,y=28,k=Math.min(200/r.bw,200/r.h),bw=r.bw*k,h=r.h*k,c=12,s='';
    s+=rect(x,y,bw,h,'#F3F4F5')+'<rect x="'+(x+c)+'" y="'+(y+c)+'" width="'+Math.max(1,bw-2*c)+'" height="'+Math.max(1,h-2*c)+'" fill="none" stroke="'+C.blue+'" stroke-width="2"/>';
    for(var i=1;i<r.nRamos-1;i++)s+=line(x+c+(bw-2*c)*i/(r.nRamos-1),y+c,x+c+(bw-2*c)*i/(r.nRamos-1),y+h-c,C.blue);
    s+=line(x,y+h+19,x+bw,y+h+19)+txt(x+bw/2,y+h+41,'bw = '+fmt(r.bw)+' cm',16,C.muted,'text-anchor="middle"');
    s+=txt(x+bw+10,y+h/2,'h = '+fmt(r.h)+' cm',16,C.muted);
    s+=txt(450,40,'Modelo '+r.modelo+' · θ = '+fmt(r.theta)+'° · α = '+fmt(r.alpha)+'°',18.5);
    var notes=r.torcao?'Estribo fechado a 90°; Asl distribuída no perímetro.':'Projeção do estribo na seção transversal.';
    var body=note(notes,w-430,17);s+='<g transform="translate(438 54)">'+body.svg+'</g>';
    if(r.torcao){var t=r.torcao;var data=fields([['he',fmt(t.he)+' cm'],['Ae',fmt(t.Ae)+' cm²'],['ue',fmt(t.ue)+' cm'],['c₁',fmt(r.c1)+' cm']],w-440,2);s+='<g transform="translate(438 '+(60+body.h)+')">'+data.svg+'</g>';}
    if(r.cortante){s+=line(26,y,26,y+55,C.blue)+'<path d="M20 '+(y+48)+' L26 '+(y+58)+' L32 '+(y+48)+'" fill="none" stroke="'+C.blue+'"/>'+txt(15,y+84,'V',16,C.blue);}
    if(r.torcao)s+='<path d="M'+(x+bw/2-25)+' '+(y+h/2)+' a25 25 0 1 1 25 25 l7 -6 m-7 6 l8 3" fill="none" stroke="'+C.blue+'" stroke-width="1.8"/>'+txt(x+bw/2+4,y+h/2,'T',16,C.blue);
    return stack([{svg:s,h:Math.max(y+h+58,250)},note('V e T: magnitudes na orientação esquemática. Posição do estribo ilustrativa; cobrimento e distribuição longitudinal não constituem detalhamento.',w,16.5,C.muted)]);
  }
  function checks(r,op,w){var parts=[];r.verificacoes.forEach(function(v){function value(x){return ['forca','momentoV','momento'].indexOf(v.unidade)>=0?val(x,v.unidade,op):fmt(x)+(v.unidade?' '+v.unidade:'');}var color=v.situacao==='ATENDE'?C.ok:v.situacao==='NÃO ATENDE'?C.bad:C.wait;
    parts.push(stack([note(v.nome+' · '+v.situacao,w,18.5,color),note('Demanda: '+value(v.demanda)+' → Capacidade: '+value(v.capacidade)+' · D/C = '+fmt(v.razao)+' · FS = '+fmt(Number.isFinite(v.demanda)&&v.demanda>0&&Number.isFinite(v.capacidade)?v.capacidade/v.demanda:NaN)+' · '+v.criterio,w,16.5,C.muted)]));
  });parts.push(note('Governante entre os critérios calculados: '+(r.governante?r.governante.nome:'—')+'. Situações com precisão integral; D/C ≤ 1 atende.',w,16.5));return stack(parts);}
  function montar(r,op,erros){op=op||{};var w=1000,inner=972,x=14,y=15,s='',cw=480,gap=12;
    function put(title,body,px,py,width){var h=36+body.h;s+= '<g class="quadro-cis">'+rect(px,py,width,h)+rect(px,py,width,36,C.head)+txt(px+12,py+25,title,20,C.text,'font-weight="600"')+'<g transform="translate('+px+' '+(py+36)+')">'+body.svg+'</g></g>';return py+h+gap;}
    var id=note('ELEMENTO — '+(op.elemento||'não informado'),inner,21);s+='<g transform="translate('+x+' '+y+')">'+id.svg+'</g>';y+=id.h;
    s+=txt(26,y+18,(r?r.modo==='AMBOS'?'Cortante + torção':r.modo==='TORCAO'?'Torção':'Cortante':'Análise indisponível')+' · NBR 6118:'+(op.norma||'2023')+' · RV11',18.5);y+=40;
    if(!r){var bad=note((erros||[]).join(' '),inner,18.5,C.bad);s+='<g transform="translate(14 '+y+')">'+bad.svg+'</g>';y+=bad.h;}
    else{
      var yy=put('Materiais / critérios',fields([['fck',fmt(r.fck)+' MPa'],['fyk',fmt(r.fyk)+' MPa'],['γc / γs',fmt(r.gammaC)+' / '+fmt(r.gammaS)],['fywd',fmt(r.fywdMPa)+' MPa']],cw,2),x,y,cw);
      var yz=put('Geometria',fields([['bw',fmt(r.bw)+' cm'],['bw,mín',fmt(r.bwMin)+' cm'],['h',fmt(r.h)+' cm'],['d',fmt(r.d)+' cm']],cw,2),x+cw+gap,y,cw);y=Math.max(yy,yz);
      var loads=[['γf',fmt(r.gammaF)]];if(r.cortante)loads.push(['VSd',val(r.cortante.VsdTf,'forca',op)],['VSk',val(r.cortante.VskTf,'forca',op)]);if(r.torcao)loads.push(['TSd',val(r.torcao.TsdTfm,'momento',op)],['TSk',val(r.torcao.TskTfm,'momento',op)]);
      y=put('Carregamentos',fields(loads,inner,3),x,y,inner);
      y=put('Modelo de cálculo / seção',modelo(r,inner),x,y,inner);
      var results=[['Demanda / ramo',fmt(r.demandaPorRamoM)+' cm²/m'],['Disponível / ramo',fmt(r.disponivelPorRamoM)+' cm²/m']];
      if(r.cortante)results.push(['Asw,calc',fmt(r.cortante.aswCalcM)+' cm²/m'],['Asw,mín',fmt(r.cortante.aswMinM)+' cm²/m']);
      if(r.torcao)results.push(['A90,calc (1 ramo)',fmt(r.torcao.a90M)+' cm²/m'],['A90,mín (1 ramo)',fmt(r.torcao.a90MinM)+' cm²/m'],['Asl,necessária',fmt(r.torcao.aslTotal)+' cm²'],['Asl,mín total',fmt(r.torcao.aslMin*r.torcao.ue)+' cm²']);
      y=put('Resultados · calculado e mínimo',fields(results,inner,2),x,y,inner);
      y=put('Verificações da armadura adotada',checks(r,op,inner),x,y,inner);
      var adopted=[['Ø estribo',fmt(r.diamEstribo)+' mm'],['Ramos',String(r.nRamos)],['s,adotado',fmt(r.sAdotado)+' cm'],['s,máx',fmt(r.sMax)+' cm']];if(r.torcao)adopted.push(['Asl,adotada',r.aslAdotada===null?'não informada':fmt(r.aslAdotada)+' cm²']);
      y=put('Solução adotada',stack([fields(adopted,inner,3),note(r.operacao==='dimensionar'?'Espaçamento sugerido automaticamente para a bitola escolhida.':'Espaçamento e armadura longitudinal mantidos conforme informados.',inner,16.5)]),x,y,inner);
      var conclusion=note('Conclusão dos critérios apresentados: '+r.atendimento+'. '+(r.atendimento==='PENDENTE'?'Complete os dados pendentes. ':'')+'Ancoragens, distribuição longitudinal e demais detalhes não são verificados nesta análise.',inner,17,r.atendimento==='ATENDE'?C.text:r.atendimento==='NÃO ATENDE'?C.bad:C.wait);s+='<g transform="translate(14 '+y+')">'+conclusion.svg+'</g>';y+=conclusion.h;
      if(r.modelo==='II'||r.modo==='AMBOS'){var n=note('Capacidades disponíveis para a combinação informada: reserva-se a parcela exigida pelo outro esforço. No modelo II, Vc varia com VSd.',inner,16.5,C.muted);s+='<g transform="translate(14 '+y+')">'+n.svg+'</g>';y+=n.h;}
      r.avisos.forEach(function(a){var n=note(FS.EntradaFlexao.decimais(String(a).replace(/<[^>]*>/g,''),fmt).replace(/cm2/g,'cm²'),inner,16,C.wait);s+='<g transform="translate(14 '+y+')">'+n.svg+'</g>';y+=n.h;});
    }
    var foot=note('Flexão Simples 1.2.0 · Cortante/Torção · RV11 · 10 N = 1 kgf; 1 kN = 100 kgf. Unidades: cm, cm²/m, MPa e '+(op.unidade==='kgf'?'kgf / kgf·m':op.unidade==='kn'?'kN / kN·m':'tf / tf·m')+'.',inner,16,C.muted);s+='<g transform="translate(14 '+y+')">'+foot.svg+'</g>';y+=foot.h+12;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="'+Math.ceil(y)+'" viewBox="0 0 1000 '+Math.ceil(y)+'" role="img" aria-label="Memorial de cortante e torção"><style>text{font-family:'+FONTE+';font-variant-numeric:tabular-nums}</style><rect width="1000" height="'+Math.ceil(y)+'" fill="white"/>'+s+'</svg>';
  }
  function atualizar(r,op,erros){ultimo=r;opAtual=op;errosAtuais=erros||[];document.getElementById('painelCisalhamento').innerHTML=r?resumoTela(r,op):'';}
  /* mesma regra de largura da aba Flexão: texto no corpo da interface */
  function larguraTela(){var w=document.getElementById('painelCisalhamento').clientWidth;return w>820?Math.min(2000,Math.round(w/.82)):0;}
  function observarLargura(){
    if(typeof ResizeObserver==='undefined')return;var ultima=0,el=document.getElementById('painelCisalhamento');if(!el)return;
    new ResizeObserver(function(){var w=larguraTela();if(Math.abs(w-ultima)>8){ultima=w;if(ultimo)el.innerHTML=resumoTela(ultimo,opAtual);}}).observe(el);
  }
  if(typeof document!=='undefined'&&document.getElementById)observarLargura();
  function resumoTela(r,op){try{return FS.ResumoHorizontal.cisalhamento(r,Object.assign({},op,{larguraTela:larguraTela()}));}catch(e){console.error('Resumo de cortante e torção:',e);return montar(r,op,errosAtuais);}}
  function exportar(){if(!ultimo)throw new Error('Corrija as entradas antes de exportar.');return FS.ResumoHorizontal.cisalhamento(ultimo,opAtual);}
  function relatorioCompleto(){
    if(!ultimo)throw new Error('Corrija as entradas antes de exportar.');
    var r=ultimo,op=opAtual,G=FS.Prancheta,V=r.cortante,T=r.torcao,f=function(x){return val(x,'forca',op);},m=function(x){return val(x,'momento',op);};
    var data=[['ρmín',fmt(r.rhoMin*100)+' %'],['fctm',fmt(r.fctm)+' MPa'],['fctd',fmt(r.fctd)+' MPa'],['Área de um ramo',fmt(r.areaPorRamo)+' cm²'],['s,exato pelo aço',fmt(r.sExato)+' cm'],['s,máx',fmt(r.sMax)+' cm']];
    if(V)data.push(['st, com barra de canto Ø 20',fmt(r.stRamos)+' cm'],['st,máx',fmt(r.stMax)+' cm'],['Vc para VSd',f(V.VcTf)],['Vsw,disp',f(V.VswRealTf)]);
    var meio=Math.ceil(data.length/2),tab=data.slice(0,meio).map(function(a,i){var b=data[i+meio]||['',''];return '<tr><th>'+G.html(a[0])+'</th><td>'+esc(a[1])+'</td><th>'+G.html(b[0])+'</th><td>'+esc(b[1])+'</td></tr>';}).join('');
    /* relações usadas, em sequência: aço disponível, resistência, combinação */
    var rel=[['Aço disponível por ramo','(π·Ø²/4)·100/s = π·'+G.cota(r.diamEstribo/10)+'²/4·100/'+G.cota(r.sAdotado)+' = '+fmt(r.disponivelPorRamoM)+' cm²/m','Cada ramo do estribo conta uma vez a cada espaçamento s.']];
    rel.push(['Aço necessário por ramo',(V&&T?'Asw,nec/n + A90,nec = '+fmt(V.aswNecM)+'/'+r.nRamos+' + '+fmt(T.a90NecM):V?'Asw,nec/n = '+fmt(V.aswNecM)+'/'+r.nRamos:'A90,nec')+' = '+fmt(r.demandaPorRamoM)+' cm²/m','Soma as parcelas dos esforços ativos, cada uma não menor que a sua mínima.']);
    if(V)rel.push(['Resistência ao cortante','VRd3 = Vc + Vsw,disp = '+f(V.VcTf)+' + '+f(V.VswRealTf)+' = '+f(V.VRd3Tf),'Vc é a parcela do concreto; Vsw, a dos estribos que sobram após reservar a torção (item 17.4.2). A biela limita em VRd2 = '+f(V.VRd2Tf)+'.']);
    if(T)rel.push(['Resistência à torção','TRd3 = '+m(T.TRd3Tfm)+' (estribos) · TRd4 = '+m(T.TRd4Tfm)+' (longitudinal) · TRd2 = '+m(T.TRd2Tfm)+' (biela)','Treliça espacial na seção vazada equivalente: he = '+fmt(T.he)+' cm, Ae = '+fmt(T.Ae)+' cm², ue = '+fmt(T.ue)+' cm (itens 17.5.1.4 a 17.5.1.6).']);
    if(V&&T)rel.push(['Bielas em conjunto','VSd/VRd2 + TSd/TRd2 = '+fmt(r.interacao)+' ≤ 1','Duas compressões somam-se na mesma parede (item 17.7.2.2).']);
    var css='body{font:10.5pt '+FONTE+';color:#000;max-width:165mm;margin:12mm auto;font-variant-numeric:tabular-nums}svg{display:block;width:100%;height:auto}h1{font-size:15pt;text-transform:uppercase;margin:0 0 2mm;border-bottom:2px solid #000}h2{font-size:11.5pt;text-transform:uppercase;border-bottom:1px solid #000;margin:7mm 0 2mm}table{width:100%;border-collapse:collapse}th,td{padding:3px 8px;border-bottom:1px solid #d9d9d9;text-align:left;font-weight:400}td{text-align:right;font-weight:700}td+th{padding-left:9mm}.marcha{list-style:none;padding:0;margin:0}.marcha li{display:grid;grid-template-columns:7mm 1fr;padding:1.6mm 0;border-bottom:1px solid #d9d9d9;break-inside:avoid}.marcha li>b{grid-row:span 9}.marcha h3{font-size:10.5pt;margin:0}.marcha p{margin:.4mm 0}.porque{color:#595959;font-size:9.5pt}button{font:inherit;padding:1.5mm 4mm;margin-bottom:4mm;background:#fff;border:1px solid #000}sub{font-size:.74em;line-height:0}section{break-inside:avoid}a{color:inherit}@page{size:A4;margin:15mm 22.5mm}@media print{body{margin:0}button{display:none}}';
    return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Memória de cálculo — Cortante/Torção</title><style>'+css+'</style><button onclick="window.print()">Imprimir / salvar PDF</button><h1>Cortante e torção · memória de cálculo</h1>'+
      '<section>'+exportar()+'</section><section><h2>Armadura por ramo × espaçamento</h2>'+FS.ResumoHorizontal.diagramaCisalhamento(r,{larguraGrafico:900})+'</section>'+
      '<h2>Relações de cálculo</h2><ol class="marcha">'+rel.map(function(p,i){return '<li><b>'+(i+1)+'</b><h3>'+esc(p[0])+'</h3><p>'+G.html(p[1])+'</p><p class="porque">'+G.html(p[2])+'</p></li>';}).join('')+'</ol>'+
      '<section><h2>Parâmetros intermediários</h2><table>'+tab+'</table></section>'+
      '<h2>Hipóteses e alcance</h2><ul><li>ABNT NBR 6118:'+esc(op.norma)+', itens 17.4, 17.5, 17.7 e 18.3.3.2. 10 N = 1 kgf.</li>'+(T?'<li>'+G.html('Asl deve estar distribuída no perímetro, com estribos fechados. Mínimo transversal por ramo: ρ·'+r.refMin+'. Asl/ue = TSd·cotg θ/(2·Ae·fywd), item 17.5.1.6.')+'</li>':'')+'<li>Ancoragem e distribuição das barras dependem do detalhamento.</li><li>Conferência das relações: <a href="https://wwwp.feb.unesp.br/pbastos/concreto2/Cortante.pdf">UNESP, Cortante</a> e <a href="https://wwwp.feb.unesp.br/pbastos/concreto2/Torcao.pdf">UNESP, Torção</a>.</li></ul><footer>Flexão Simples 1.2.0 / RV11 · Elemento: '+esc(op.elemento||'não informado')+'</footer></html>';
  }
  FS.PainelCisalhamento={montar:montar,atualizar:atualizar,exportar:exportar,relatorioCompleto:relatorioCompleto};
})(typeof window!=='undefined'?window:globalThis);
