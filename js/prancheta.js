/* ---------------------------------------------------------------------------
   Flexão Simples — prancheta: vocabulário gráfico dos resumos (RV12)

   Tipologia de folha técnica: Arial Narrow preta, traço fino, contorno da
   peça grosso, cota com risco oblíquo e valor em caixinha, chamada em círculo,
   título de vista sublinhado. Cor só para a situação (atende / não atende) e
   para a segunda armadura (N2). Só desenho: nenhum valor é calculado aqui.
   --------------------------------------------------------------------------- */
(function (root) {
  'use strict';
  var FS = root.FS = root.FS || {};
  var FONTE = '"Arial Narrow","Liberation Sans Narrow","Nimbus Sans Narrow",Arial,sans-serif';
  var C = { tinta: '#000000', mudo: '#595959', cinza: '#808080', fio: '#BFBFBF', calc: '#F2F2F2',
    n2: '#0060C0', ok: '#1F6B2E', okF: '#E8F1E6', nao: '#B00000', naoF: '#F8E3E3',
    aviso: '#8A5A00', avisoF: '#FBF0D9', info: '#4D4D4D', infoF: '#ECECEC' };

  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c];
    });
  }
  function R2(v) { return Math.round(v * 100) / 100; }
  function fin(v) { return typeof v === 'number' && isFinite(v); }

  /* ------------------------------------------------ números */
  function fmt(v, n) {
    if (v === null || v === undefined || Number.isNaN(v)) return '—';
    if (v === Infinity) return '∞';
    if (!Number.isFinite(v)) return '—';
    n = n === undefined ? 2 : Math.min(n, 2);
    if (v === 0) v = 0;
    if (v !== 0 && Math.abs(v) < .005) return v.toExponential(2).replace('.', ',');
    return v.toLocaleString('pt-BR', { minimumFractionDigits: n, maximumFractionDigits: n });
  }
  /* medida de desenho: sem zeros à direita */
  function cota(v) { return fin(v) ? v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : '—'; }

  /* ------------------------------------------------ símbolos com índice */
  var SUB = {};
  ('As,adotado As,calc As,mín As,máx As,nec As Asl,adotado Asl,calc Asl,mín Asl,nec Asl Asw,adotado Asw,calc Asw,mín Asw,nec Asw ' +
   'Ac Ae ρmín βx,lim βx γc γs γf αc ηc MSd MRd MSk Md,mín fctk,sup σs MLim VSd VSk VRd VRd2 VRd3 Vc Vsw,disp TSd TSk TRd TRd2 TRd3 TRd4 ' +
   'fck fyk fcd fyd fywd bw bw,mín bf hf he ue εc εs εyd Rcc Rst Rsc s,adotado s,máx s,exato c₁')
    .split(' ').forEach(function (k) { if (k !== 'c₁') SUB[k] = [k.charAt(0), k.slice(1).replace(/^,/, '')]; });
  SUB['As′'] = ['A′', 's']; SUB['As′,adotado'] = ['A′', 's,adotado']; SUB['As′,calc'] = ['A′', 's,calc'];
  SUB['A90,adotado'] = ['A', '90,adotado']; SUB['A90,calc'] = ['A', '90,calc']; SUB['A90,mín'] = ['A', '90,mín']; SUB['A90,nec'] = ['A', '90,nec']; SUB.A90 = ['A', '90'];
  ['adotado', 'calc', 'mín', 'nec'].forEach(function (k) { SUB['Aramo,' + k] = ['A', 'ramo,' + k]; }); SUB.Aramo = ['A', 'ramo'];
  SUB['εs′'] = ['ε′', 's']; SUB['σs′'] = ['σ′', 's']; SUB['εc2'] = ['ε', 'c2']; SUB['εcu'] = ['ε', 'cu']; SUB.W0 = ['W', '0']; SUB.Vsw = ['V', 'sw'];
  SUB.fctm = ['f', 'ct,m']; SUB.fctd = ['f', 'ctd']; SUB['fctk,inf'] = ['f', 'ctk,inf'];
  SUB['As,princ'] = ['A', 's,princ']; SUB['As,ref'] = ['A', 's,ref']; SUB['ρs,mín'] = ['ρ', 's,mín'];
  SUB['TRd3,disponível'] = ['T', 'Rd3,disp']; SUB['st,máx'] = ['s', 't,máx']; SUB.st = ['s', 't'];
  var RX = new RegExp('(^|[^A-Za-zÀ-ÿ])(' + Object.keys(SUB).sort(function (a, b) { return b.length - a.length; }).join('|') +
    ')(?=$|[^A-Za-zÀ-ÿ′])', 'g');
  function partes(t) {
    var s = String(t), out = [], last = 0, m; RX.lastIndex = 0;
    while ((m = RX.exec(s))) {
      out.push([s.slice(last, m.index) + m[1] + SUB[m[2]][0], 0], [SUB[m[2]][1], 1]);
      last = m.index + m[0].length;
    }
    out.push([s.slice(last), 0]); return out;
  }
  function math(t, f) {
    return partes(t).map(function (p) {
      return p[1] ? '<tspan font-size="' + R2(f * .74) + '" baseline-shift="' + R2(-f * .18) + '">' + esc(p[0]) + '</tspan>' : esc(p[0]);
    }).join('');
  }

  /* mesmos índices em HTML, para tabelas e marcha de cálculo */
  function html(t) { return partes(t).map(function (p) { return p[1] ? '<sub>' + esc(p[0]) + '</sub>' : esc(p[0]); }).join(''); }

  /* ------------------------------------------------ largura do texto
     Arial Narrow tem 82 % do avanço da Arial. Sem fonte estreita instalada
     (celular, por exemplo) o texto sai em Arial comprimida para a mesma
     largura: a folha não muda de composição de um computador para outro. */
  var ctx = null, estreita = true;
  function contexto() {
    if (ctx || typeof document === 'undefined' || !document.createElement) return ctx;
    var cv = document.createElement('canvas'); ctx = cv.getContext && cv.getContext('2d');
    if (ctx) {
      var prova = 'As,adotado 0123456789'; ctx.font = '72px ' + FONTE; var a = ctx.measureText(prova).width;
      ctx.font = '72px Arial,sans-serif'; estreita = a < ctx.measureText(prova).width * .92;
    }
    return ctx;
  }
  function medir(t, f, b) {
    var c = contexto(); if (!c) return String(t).length * f * (b ? .46 : .44);
    c.font = (b ? '700 ' : '400 ') + f + 'px ' + (estreita ? FONTE : 'Arial,sans-serif');
    return c.measureText(t).width * (estreita ? 1 : .82);
  }
  function largura(t, f, b) {
    return partes(t).reduce(function (s, p) { return s + (p[0] ? medir(p[0], p[1] ? f * .74 : f, b) : 0); }, 0);
  }
  function quebrar(t, w, f, b) {
    var out = [], s = '';
    String(t).split(/\s+/).forEach(function (k) {
      if (s && largura(s + ' ' + k, f, b) > w) { out.push(s); s = ''; }
      if (largura(k, f, b) > w) Array.from(k).forEach(function (c) { if (s && largura(s + c, f, b) > w) { out.push(s); s = ''; } s += c; });
      else s += (s ? ' ' : '') + k;
    });
    if (s) out.push(s); return out;
  }

  /* ------------------------------------------------ situação */
  var SIT = { 'ATENDE': [C.ok, C.okF], 'NÃO ATENDE': [C.nao, C.naoF], 'CAPACIDADE': [C.info, C.infoF] };
  function cor(s) { return (SIT[s] || [C.aviso])[0]; }
  function fundo(s) { return (SIT[s] || [0, C.avisoF])[1]; }

  /* ------------------------------------------------ prancheta */
  function nova(W) {
    var P = [], a;
    function traco(o) {
      o = o || {};
      return ' stroke="' + (o.cor || C.tinta) + '" stroke-width="' + (o.w || 1) + '"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '');
    }
    a = {
      W: W,
      raw: function (s) { P.push(s); },
      /* o: b negrito · a âncora · cor · rot graus · halo contorno branco */
      t: function (x, y, t, f, o) {
        o = o || {}; f = f || 17; contexto();
        P.push('<text x="' + R2(x) + '" y="' + R2(y) + '" font-size="' + f + '" fill="' + (o.cor || C.tinta) + '"' +
          (o.b ? ' font-weight="700"' : '') + (o.a ? ' text-anchor="' + o.a + '"' : '') +
          (o.rot ? ' transform="rotate(' + o.rot + ' ' + R2(x) + ' ' + R2(y) + ')"' : '') +
          (o.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"' : '') +
          (estreita ? '' : ' textLength="' + R2(largura(t, f, o.b)) + '" lengthAdjust="spacingAndGlyphs"') +
          '>' + math(t, f) + '</text>');
      },
      l: function (x1, y1, x2, y2, o) { P.push('<path d="M' + R2(x1) + ' ' + R2(y1) + ' L' + R2(x2) + ' ' + R2(y2) + '" fill="none"' + traco(o) + '/>'); },
      ret: function (x, y, w, h, o) { o = o || {}; P.push('<rect x="' + R2(x) + '" y="' + R2(y) + '" width="' + R2(Math.max(0, w)) + '" height="' + R2(Math.max(0, h)) + '" fill="' + (o.fill || 'none') + '"' + (o.semFio ? '' : traco(o)) + '/>'); },
      path: function (d, o) { o = o || {}; P.push('<path d="' + d + '" fill="' + (o.fill || 'none') + '"' + (o.semFio ? '' : traco(o)) + (o.junta ? ' stroke-linejoin="round"' : '') + '/>'); },
      ponto: function (x, y, r, o) { o = o || {}; P.push('<circle cx="' + R2(x) + '" cy="' + R2(y) + '" r="' + R2(r) + '" fill="' + (o.fill || C.tinta) + '"' + (o.cor ? traco(o) : '') + '/>'); },
      para: function (x, y, t, w, f, o) { quebrar(t, w, f, o && o.b).forEach(function (s) { a.t(x, y, s, f, o); y += f + 5; }); return y; },
      /* quadro: título em caixa-alta com fio grosso; nota cinza à direita */
      quadro: function (x, y, w, h, titulo, nota) {
        a.ret(x, y, w, h, { fill: '#fff' }); a.t(x + 10, y + 19, titulo, 16.5, { b: 1 });
        if (nota) a.t(x + w - 10, y + 19, nota, 14, { cor: C.mudo, a: 'end' });
        a.l(x, y + 27, x + w, y + 27, { w: 1.5 });
      },
      /* seta com corpo e ponta cheia em (x2,y2) */
      seta: function (x1, y1, x2, y2, o) {
        o = o || {}; var w = o.w || 2, L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, p = 9, q = 3.6;
        a.l(x1, y1, x2 - ux * p * .8, y2 - uy * p * .8, { cor: o.cor, w: w });
        P.push('<path d="M' + R2(x2) + ' ' + R2(y2) + ' L' + R2(x2 - ux * p - uy * q) + ' ' + R2(y2 - uy * p + ux * q) + ' L' + R2(x2 - ux * p + uy * q) + ' ' + R2(y2 - uy * p - ux * q) + ' Z" fill="' + (o.cor || C.tinta) + '"/>');
      },
      /* caixinha com o valor, centrada em (x,y); rot = na vertical */
      caixa: function (x, y, t, rot) {
        var f = 15, w = largura(t, f) + 10, h = 19;
        if (rot) { a.ret(x - h / 2, y - w / 2, h, w, { fill: '#fff', w: .9 }); a.t(x + 5, y, t, f, { a: 'middle', rot: -90 }); }
        else { a.ret(x - w / 2, y - h / 2, w, h, { fill: '#fff', w: .9 }); a.t(x, y + 5, t, f, { a: 'middle' }); }
        return w;
      },
      risco: function (x, y) { a.l(x - 4.5, y + 4.5, x + 4.5, y - 4.5, { w: 1.1 }); },
      cotaH: function (x1, x2, y, t, de) {
        [x1, x2].forEach(function (x) { if (fin(de)) a.l(x, de, x, y + (y > de ? 5 : -5), { cor: C.cinza, w: .7 }); });
        var w = largura(t, 15) + 10, cabe = x2 - x1 >= w + 12;
        a.l(x1 - 5, y, x2 + 5, y, { w: .9 }); a.risco(x1, y); a.risco(x2, y);
        if (cabe) a.caixa((x1 + x2) / 2, y, t); else a.caixa(x2 + 9 + w / 2, y, t);
      },
      /* lado: +1 põe a caixinha à direita quando ela não cabe entre os riscos */
      cotaV: function (x, y1, y2, t, de, lado) {
        [y1, y2].forEach(function (y) { if (fin(de)) a.l(de, y, x + (x > de ? 5 : -5), y, { cor: C.cinza, w: .7 }); });
        var w = largura(t, 15) + 10, cabe = y2 - y1 >= w + 12;
        a.l(x, y1 - 5, x, y2 + 5, { w: .9 }); a.risco(x, y1); a.risco(x, y2);
        if (cabe) a.caixa(x, (y1 + y2) / 2, t, true); else a.caixa(x + (lado || 1) * (8 + w / 2), (y1 + y2) / 2, t);
      },
      /* chamada N1, N2 em círculo, com linha até o ponto (px,py) */
      chamada: function (cx, cy, t, px, py, c) {
        var L = Math.hypot(px - cx, py - cy) || 1, r = 11.5;
        a.l(cx + (px - cx) / L * r, cy + (py - cy) / L * r, px, py, { cor: c }); a.ponto(px, py, 2, { fill: c || C.tinta });
        P.push('<circle cx="' + R2(cx) + '" cy="' + R2(cy) + '" r="' + r + '" fill="#fff" stroke="' + (c || C.tinta) + '" stroke-width="1.2"/>');
        a.t(cx, cy + 5, t, 14, { a: 'middle', cor: c });
      },
      /* título de vista: caixa-alta, sublinhado, com legenda embaixo */
      vista: function (x, y, t, legenda) {
        a.t(x, y, t, 16, { b: 1 }); a.l(x, y + 4, x + largura(t, 16, 1), y + 4, { w: 1.2 });
        [].concat(legenda || []).forEach(function (s, i) { a.t(x, y + 21 + i * 17, s, 14.5); });
      },
      selo: function (xr, y, s) {
        var f = 19, w = largura(s, f, 1) + 28, c = cor(s);
        a.ret(xr - w, y, w, 32, { fill: fundo(s), cor: c, w: 1.6 }); a.t(xr - w / 2, y + 22.5, s, f, { b: 1, a: 'middle', cor: c }); return w;
      },
      /* barra de uso: 100 % marcado pelo próprio contorno */
      uso: function (x, y, w, h, v, c) {
        a.ret(x, y, w, h, { fill: '#fff' });
        if (v > 0) a.ret(x + 1.2, y + 1.2, (w - 2.4) * Math.min(v, 1), h - 2.4, { fill: c, semFio: 1 });
      },
      fim: function (h, nome) {
        h = Math.ceil(h);
        return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + h + '" viewBox="0 0 ' + W + ' ' + h +
          '" role="img" aria-label="' + esc(nome) + '" data-revisao="RV12" data-resumo="horizontal"><style>text{font-family:' + FONTE +
          ';font-stretch:condensed;font-variant-numeric:tabular-nums}</style><defs>' +
          '<pattern id="hach" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><path d="M0 0 V7" stroke="#000" stroke-width="1.1"/></pattern>' +
          '<pattern id="hacf" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#fff"/><path d="M0 0 V9" stroke="#8c8c8c" stroke-width=".9"/></pattern></defs>' +
          '<rect width="' + W + '" height="' + h + '" fill="#fff"/>' + P.join('') + '</svg>';
      }
    };
    return a;
  }

  FS.Prancheta = { C: C, FONTE: FONTE, SIMBOLOS: SUB, esc: esc, R2: R2, fin: fin, fmt: fmt, cota: cota, math: math, html: html, largura: largura,
    quebrar: quebrar, cor: cor, fundo: fundo, nova: nova };
})(typeof window !== 'undefined' ? window : globalThis);
