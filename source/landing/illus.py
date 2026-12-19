import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# Soft isometric architectural illustrations (pure SVG, no external assets)
import math
C30=math.cos(math.pi/6); S30=0.5
P=dict(mint='#CDECE1',mint2='#A9DCC9',mint3='#86C9B1',sky='#D5E6FC',sky2='#B4D2F5',sky3='#8FB9EA',lav='#E6DDF8',lav2='#CFC0F0',lav3='#B3A0E4',
 butter='#FFF1C9',butter2='#FFE49B',butter3='#F5CE63',peach='#FFDCCB',peach2='#FFC3A8',peach3='#F4A383',white='#FFFFFF',ink='#405C66',bg='#F8FCFD')
class Scene:
    def __init__(s,w,h,ox,oy,sc):
        s.w,s.h,s.ox,s.oy,s.sc=w,h,ox,oy,sc; s.items=[]; s.defs=[]; s.n=0; s.bb=[1e9,1e9,-1e9,-1e9]
    def grow(s,x,y,r=0):
        b=s.bb; b[0]=min(b[0],x-r);b[1]=min(b[1],y-r);b[2]=max(b[2],x+r);b[3]=max(b[3],y+r)
    def p(s,x,y,z): return (s.ox+(x-y)*C30*s.sc, s.oy+(x+y)*S30*s.sc-z*s.sc)
    def pts(s,L): return ' '.join('%.1f,%.1f'%s.p(*q) for q in L)
    def grad(s,c1,c2,vert=True,r=False):
        s.n+=1; i='g%d'%s.n
        if r: s.defs.append(f'<radialGradient id="{i}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></radialGradient>')
        else: s.defs.append(f'<linearGradient id="{i}" x1="0" y1="0" x2="{0 if vert else 1}" y2="{1 if vert else 0}"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>')
        return f'url(#{i})'
    def poly(s,L,fill,depth,stroke='#fff',sw=1.4,op=1):
        for q in L: s.grow(*s.p(*q))
        s.items.append((depth,f'<polygon points="{s.pts(L)}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" opacity="{op}"/>'))
    def raw(s,depth,svg): s.items.append((depth,svg))
    def shadow(s,x,y,w,d,depth,op=.18):
        L=[(x+.25,y+.35,0),(x+w+.45,y+.35,0),(x+w+.45,y+d+.5,0),(x+.25,y+d+.5,0)]
        s.items.append((depth-.01,f'<polygon points="{s.pts(L)}" fill="#6a8f9c" opacity="{op}" filter="url(#blur)"/>'))
    def win(s,face,x,y,z,w,d,h,u0,v0,uw,vh,lit=False,depth=0):
        # face 'L' plane y=y+d along x ; 'R' plane x=x+w along y
        if face=='L': q=[(x+u0,y+d,z+v0),(x+u0+uw,y+d,z+v0),(x+u0+uw,y+d,z+v0+vh),(x+u0,y+d,z+v0+vh)]
        else: q=[(x+w,y+u0,z+v0),(x+w,y+u0+uw,z+v0),(x+w,y+u0+uw,z+v0+vh),(x+w,y+u0,z+v0+vh)]
        fill=P['butter'] if lit else '#EAF4FD'
        s.items.append((depth+.005,f'<polygon points="{s.pts(q)}" fill="{fill}" stroke="#fff" stroke-width=".8" stroke-linejoin="round" opacity=".95"/>'))
    def box(s,x,y,z,w,d,h,col,wins=None,shadow=True,top=None):
        c=P[col];c2=P[col+'2'];c3=P[col+'3'] if col+'3' in P else c2
        dep=x+y+ (w+d)/2 + z*.01
        if shadow and z==0: s.shadow(x,y,w,d,dep)
        topc=top or c; 
        s.poly([(x,y,z+h),(x+w,y,z+h),(x+w,y+d,z+h),(x,y+d,z+h)],s.grad('#fff',topc),dep+.002)
        s.poly([(x,y+d,z),(x+w,y+d,z),(x+w,y+d,z+h),(x,y+d,z+h)],s.grad(c,c2),dep)
        s.poly([(x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h)],s.grad(c2,c3),dep)
        if wins:
            nu,nv,fa=wins  # grid on face
            for face in ('L','R'):
                span=(w if face=='L' else d)
                cols=nu if face=='L' else max(1,nu-1)
                for i in range(cols):
                    for j in range(nv):
                        uw=span/cols*.5; u0=span/cols*(i+.25); vh=h/nv*.5; v0=h/nv*(j+.3)
                        s.win(face,x,y,z,w,d,h,u0,v0,uw,vh,lit=((i*3+j*2+(1 if face=='R' else 0))%5==0),depth=dep)
        return dep
    def gable(s,x,y,z,w,d,h,rh,wall,roof,ov=.18):
        c=P[wall];c2=P[wall+'2'];r=P[roof];r2=P[roof+'2'];r3=P[roof+'3']
        dep=x+y+(w+d)/2+z*.01
        s.shadow(x,y,w,d,dep)
        s.poly([(x,y+d,z),(x+w,y+d,z),(x+w,y+d,z+h),(x,y+d,z+h)],s.grad(c,c2),dep)
        s.poly([(x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h)],s.grad(c2,P[wall+'3'] if wall+'3' in P else c2),dep)
        # gable triangle on right wall
        s.poly([(x+w,y,z+h),(x+w,y+d,z+h),(x+w,y+d/2,z+h+rh)],s.grad(c2,c2),dep+.001)
        # roof front slope
        s.poly([(x-ov,y+d+ov,z+h-.02),(x+w+ov,y+d+ov,z+h-.02),(x+w+ov,y+d/2,z+h+rh),(x-ov,y+d/2,z+h+rh)],s.grad(r,r2),dep+.004)
        # roof back slope visible top edge strip
        s.poly([(x-ov,y+d/2,z+h+rh),(x+w+ov,y+d/2,z+h+rh),(x+w+ov,y-ov,z+h-.02),(x-ov,y-ov,z+h-.02)],s.grad(r2,r3),dep+.003)
        # door + windows on left face
        s.win('L',x,y,z,w,d,h,w*.42,0,w*.16,h*.62,lit=True,depth=dep)
        for u in (w*.12,w*.72): s.win('L',x,y,z,w,d,h,u,h*.3,w*.16,h*.36,depth=dep)
        s.win('R',x,y,z,w,d,h,d*.3,h*.3,d*.4,h*.36,lit=True,depth=dep)
    def tree(s,x,y,r=.55,col='mint',z=0):
        dep=x+y+.3
        L=[(x-.2,y-.2,0),(x+.3,y+.4,0)]
        cx,cy=s.p(x,y,0)
        s.raw(dep-.02,f'<ellipse cx="{cx+4:.1f}" cy="{cy+2:.1f}" rx="{r*s.sc*.8:.1f}" ry="{r*s.sc*.38:.1f}" fill="#6a8f9c" opacity=".18" filter="url(#blur)"/>')
        tx,ty=s.p(x,y,0)
        s.raw(dep,f'<rect x="{tx-3:.1f}" y="{ty-r*s.sc*.9:.1f}" width="6" height="{r*s.sc*.9:.1f}" rx="3" fill="{P["peach2"]}"/>')
        fx,fy=s.p(x,y,r*1.5)
        g=s.grad(P[col],P[col+'3'],r=True)
        s.grow(fx,fy,r*s.sc*.95)
        s.raw(dep+.001,f'<circle cx="{fx:.1f}" cy="{fy:.1f}" r="{r*s.sc*.95:.1f}" fill="{g}" stroke="#fff" stroke-width="1.2"/>')
    def slab(s,x,y,w,d,h=.5,top='mint',side='mint2',side2='mint3'):
        c=P[top]; dep=-50
        s.poly([(x,y+d,-h),(x+w,y+d,-h),(x+w,y+d,0),(x,y+d,0)],s.grad(P[side],P[side2]),dep)
        s.poly([(x+w,y,-h),(x+w,y+d,-h),(x+w,y+d,0),(x+w,y,0)],s.grad(P[side2],P[side2]),dep)
        s.poly([(x,y,0),(x+w,y,0),(x+w,y+d,0),(x,y+d,0)],s.grad('#F3FBF7',P[top]),dep-.1)
    def tile(s,x,y,w,d,col,dep=-40,z=0.02,op=1):
        s.poly([(x,y,z),(x+w,y,z),(x+w,y+d,z),(x,y+d,z)],P[col],dep,sw=.8,op=op)
    def svg(s,extra='',bg=None,pad=.06,yshift=0,kmax=2.0):
        items=sorted(s.items,key=lambda t:t[0])
        defs='<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>'+''.join(s.defs)
        x0,y0,x1,y1=s.bb; bw,bh=x1-x0,y1-y0
        k=min(s.w*(1-2*pad)/bw,s.h*(1-2*pad)/bh,kmax)
        tx=s.w/2-k*(x0+bw/2); ty=s.h/2-k*(y0+bh/2)+yshift
        b=f'<rect width="{s.w}" height="{s.h}" fill="{bg}"/>' if bg else ''
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}" role="img" aria-hidden="true"><defs>{defs}</defs>{b}{extra}'
                f'<g transform="translate({tx:.1f} {ty:.1f}) scale({k:.4f})">'+''.join(t[1] for t in items)+'</g></svg>')

def cloud(cx,cy,sc=1,op=.9):
    return f'<g opacity="{op}" fill="#fff"><ellipse cx="{cx}" cy="{cy}" rx="{34*sc}" ry="{12*sc}"/><ellipse cx="{cx-14*sc}" cy="{cy-8*sc}" rx="{16*sc}" ry="{12*sc}"/><ellipse cx="{cx+10*sc}" cy="{cy-12*sc}" rx="{18*sc}" ry="{14*sc}"/></g>'

def hero_scene():
    s=Scene(900,840,450,350,62)
    s.slab(-1,-1,8,8,.7)
    # soft garden path
    s.tile(0,3.1,7,.9,'butter'); s.tile(3.1,0,.9,3.2,'butter')
    # pool
    s.poly([(4.5,4.2,0.03),(6.4,4.2,0.03),(6.4,5.8,0.03),(4.5,5.8,0.03)],s.grad(P['sky'],P['sky2']),-30,sw=2)
    # tower
    s.box(0,0,0,1.8,1.8,4.8,'lav',wins=(3,8,0))
    s.box(.15,.15,4.8,1.5,1.5,.5,'lav')
    s.box(.3,.3,5.3,1.2,1.2,.35,'butter')
    # low condo wing
    s.box(2,0,0,1.6,1.6,3,'sky',wins=(3,5,0))
    # house
    s.gable(0.2,4.4,0,2.4,1.9,1.4,1.0,'butter','peach')
    # townhouse row
    s.box(4.2,0.1,0,2.2,1.2,2.1,'peach',wins=(3,4,0))
    s.box(4.2,1.4,0,2.2,1.2,1.7,'mint',wins=(3,3,0))
    for (x,y,r,c) in [(3.4,3.5,.6,'mint'),(6.6,3.2,.5,'mint'),(2.9,6.3,.55,'mint'),(6.8,6.3,.7,'mint'),(3.5,5.9,.4,'butter')]: s.tree(x,y,r,c)
    sun=f'<circle cx="760" cy="120" r="56" fill="url(#sunG)" opacity=".9"/>'
    s.defs.append('<radialGradient id="sunG" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF8DE"/><stop offset="1" stop-color="#FFE49B"/></radialGradient>')
    return s.svg(extra=sun+cloud(150,150,1.4)+cloud(730,330,1)+cloud(170,560,.9,.7),pad=.03)

def listing_scene(kind,pal=('mint','sky','butter'),w=800,h=600,seed=0):
    """illustrated 'photo' used for DEMO listings (clearly illustrations, not real photos)"""
    s=Scene(w,h,w*.5,h*.46,52)
    a,b,c=pal
    s.slab(-1.2,-1.2,7.4,7.4,.5,top='mint')
    if kind=='house':
        s.tile(.3,3.3,6,.9,'butter'); s.gable(.4,1.2,0,3.2,2.4,1.5,1.2,'butter','peach'); s.box(4.2,.8,0,1.3,1.5,1.0,a)
        s.tree(5.6,4.6,.8,'mint'); s.tree(0,4.2,.6); s.tree(5.8,0.2,.5,'butter')
    elif kind=='condo':
        s.box(1,1,0,2.4,2.4,5.2,'lav',wins=(4,9,0)); s.box(3.6,.4,0,1.8,1.8,3.2,'sky',wins=(3,6,0)); s.tree(.3,4.2,.6); s.tree(5.4,4.4,.7)
        s.poly([(1.2,4.4,.03),(3.4,4.4,.03),(3.4,5.6,.03),(1.2,5.6,.03)],s.grad(P['sky'],P['sky2']),-30,sw=2)
    elif kind=='town':
        for i,cc in enumerate(['peach','butter','mint']): s.box(.2+i*1.6,1.0,0,1.5,2.6,2.6-(i%2)*.4,cc,wins=(2,4,0))
        s.tree(5.6,4.4,.7); s.tree(.2,4.8,.5,'butter')
    elif kind=='land':
        for i in range(4):
            for j in range(3): s.tile(.4+i*1.4,.6+j*1.4,1.25,1.25,'mint' if (i+j)%2 else 'butter',dep=-40,z=.03)
        s.box(2.4,2.4,0,.15,.15,1.4,'peach',shadow=False); s.box(1.9,2.3,1.4,1.2,.12,.7,'butter',shadow=False)
        s.tree(5.6,.6,.7); s.tree(.2,5.0,.6)
    elif kind=='shop':
        s.box(.6,1.2,0,4.6,2.4,2.2,'sky',wins=(5,3,0)); s.box(.6,1.2,2.2,4.6,2.4,.3,'butter'); s.tree(5.8,4.4,.6); s.tree(.2,4.6,.5,'butter')
    sun=f'<circle cx="{w*.82:.0f}" cy="{h*.16:.0f}" r="{h*.07:.0f}" fill="#FFE9A8" opacity=".9"/>'
    bgrad=f'<defs><linearGradient id="bgS{seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D5E6FC"/><stop offset="1" stop-color="#F8FCFD"/></linearGradient></defs><rect width="{w}" height="{h}" fill="url(#bgS{seed})"/>'
    return s.svg(extra=bgrad+sun+cloud(w*.2,h*.18,1.2)+cloud(w*.65,h*.3,.8,.7),pad=.1,yshift=h*.03,kmax=1.7)

def tile_scene(kind,w=520,h=400):
    """small feature illustrations"""
    s=Scene(w,h,w*.5,h*.5,44)
    return listing_scene(kind,w=w,h=h)

if __name__=='__main__':
    import os
    os.makedirs((KOUT+'/landing_out'),exist_ok=True)
    open((KOUT+'/landing_out/hero.svg'),'w').write(hero_scene())
    for k in ['house','condo','town','land','shop']: open(f'{KOUT}/landing_out/l_{k}.svg','w').write(listing_scene(k,seed=1))
    print('ok')
