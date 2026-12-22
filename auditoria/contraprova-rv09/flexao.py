"""Contraprova independente (nao reaproveita codigo da ferramenta).
Flexao: fibras de concreto (parabola-retangulo ou bloco) + compatibilidade, solver proprio.
Le resultados do motor via stdin (JSON lista de {caso, e, r})."""
import json, sys, math
def par(fck,norma='2014'):
    if fck<=50: lam,ac,e2,eu,n=.8,.85,2.,3.5,2.
    else:
        lam=.8-(fck-50)/400; ac=.85*(1-(fck-50)/200)
        e2=2+.085*(fck-50)**.53; eu=2.6+35*((90-fck)/100)**4; n=1.4+23.4*((90-fck)/100)**4
    eta=1. if (fck<=40 or norma=='2014') else (40/fck)**(1/3)
    fctm=.3*fck**(2/3) if fck<=50 else 2.12*math.log(1+.11*fck)
    return dict(lam=lam,ac=ac,e2=e2,eu=eu,n=n,eta=eta,fctm=fctm)
def aco(eps,fyd,tipo):
    s=math.copysign(1,eps);a=abs(eps)/1000;E=21000
    if tipo=='A': return s*min(a*E,fyd)
    e1=.7*fyd/E; ey=e1+.002
    if a<=e1: return s*a*E
    if a>=ey: return s*fyd
    # NBR: trecho curvo parabolico entre 0,7fyd e fyd
    return s*fyd*(1-.3*((ey-a)/(ey-e1))**2)
def larg(y,e): # largura na profundidade y
    return e['bf'] if (e['secao']=='T' and y<e['hf']) else e['bw']
def estado(x,e,p,fcd,fyd,modelo,N=4000):
    h=e['d']+e['dl'];d=e['d'];eu,e2=p['eu'],p['e2']
    if x<=eu/(eu+10)*d: ec=10*x/(d-x)
    elif x<=h: ec=eu
    else: ec=e2*x/(x-h*(1-e2/eu))
    es=ec*(d-x)/x; esl=ec*(x-e['dl'])/x
    R=M=0.;dy=h/N
    for i in range(N):
        y=(i+.5)*dy
        if modelo=='bloco': sig=p['ac']*p['eta']*fcd if y<p['lam']*x else 0
        else:
            ey=ec*(x-y)/x
            sig=0 if ey<=0 else (.85*p['eta']*fcd*(p['ac']/.85)*(1-(1-ey/e2)**p['n']) if ey<e2 else p['ac']*p['eta']*fcd)
        f=sig*larg(y,e)*dy; R+=f; M+=f*(d-y)
    ss=aco(es,fyd,e['tipoAco']); sl=aco(esl,fyd,e['tipoAco'])
    return R,M,ss,sl
def MRd(e,As,Asl,modelo='bloco',norma='2014'):
    p=par(e['fck'],norma);fcd=e['fck']/10/e['gammaC'];fyd=e['fyk']/10/e['gammaS']
    a,b=1e-6,2*(e['d']+e['dl'])
    for _ in range(60):
        x=(a+b)/2;R,M,ss,sl=estado(x,e,p,fcd,fyd,modelo,1500)
        if R+Asl*sl-As*ss>0:b=x
        else:a=x
    R,M,ss,sl=estado(x,e,p,fcd,fyd,modelo,20000)
    return (M+Asl*sl*(e['d']-e['dl']))/1000,x
def asmin_norma(e):
    p=par(e['fck']);h=e['d']+e['dl'];bw=e['bw'];fcd=e['fck']/10/e['gammaC'];fyd=e['fyk']/10/e['gammaS']
    if e['secao']=='T':
        A1=(e['bf']-bw)*e['hf'];A2=bw*h;A=A1+A2
        yb=(A1*(h-e['hf']/2)+A2*h/2)/A
        I=(e['bf']-bw)*e['hf']**3/12+A1*(h-e['hf']/2-yb)**2+bw*h**3/12+A2*(h/2-yb)**2
        W=I/yb
    else: A=bw*h;W=bw*h*h/6
    Md=.8*W*1.3*p['fctm']/10
    b=e['bf'] if e['secao']=='T' else bw
    s=.85*fcd;y=e['d']-math.sqrt(e['d']**2-2*Md/(s*b))
    return W,Md/1000,Md/(fyd*(e['d']-y/2)),.0015*A
if __name__=='__main__':
    for c in json.load(sys.stdin):
        e=c['e'];r=c['r'];As,Asl=r['As'],r['Asl']
        mb,xb=MRd(e,As,Asl,'bloco');mp,_=MRd(e,As,Asl,'pr');m23,_=MRd(e,As,Asl,'bloco','2023')
        W,Mm,am,a015=asmin_norma(e)
        f=r['MRd'] /1000
        print(f"{c['caso']:<34} MRd={f:8.3f} bloco={mb:8.3f} ({100*(f/mb-1):+.2f}%) par-ret={mp:8.3f} ({100*(f/mp-1):+.2f}%) 2023={m23:8.3f} ({100*(f/m23-1):+.2f}%) | x={r['x']:.2f}/{xb:.2f} | Asmin={r['asMin']:.2f} norma={max(am,a015):.2f} Md,min={r['MdMinTfm']:.3f}/{Mm:.3f}")
