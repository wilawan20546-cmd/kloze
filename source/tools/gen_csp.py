# Writes the /app/ Content-Security-Policy into vercel.json. The app's three inline <script> blocks are allowed by SHA-256
# (so inline injected scripts are not); external scripts are limited to cdn.jsdelivr.net (each one carries an SRI hash).
import os,re,json,hashlib,base64,sys
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
def build():
    s=open(R+'/app/index.html',encoding='utf-8').read()
    hs=[]
    for a,b in re.findall(r'<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>',s,re.S):
        if b.strip(): hs.append("'sha256-"+base64.b64encode(hashlib.sha256(b.encode('utf-8')).digest()).decode()+"'")
    return ("default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net "+' '.join(hs)+"; "
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; "
      "connect-src 'self' https://cdn.jsdelivr.net https://tessdata.projectnaptha.com; worker-src 'self' blob:; "
      "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'")
if __name__=='__main__':
    p=R+'/vercel.json';raw=open(p,encoding='utf-8').read();v=json.loads(raw);csp=build()
    ent=[h for h in v['headers'] if h['source']=='/app/']
    if ent: ent[0]['headers']=[{'key':'Content-Security-Policy','value':csp}]
    else:
        i=[k for k,h in enumerate(v['headers']) if h['source']=='/'][0]
        v['headers'].insert(i+1,{'source':'/app/','headers':[{'key':'Content-Security-Policy','value':csp}]})
    open(p,'w',encoding='utf-8').write(json.dumps(v,indent=1,ensure_ascii=False)+("\n" if raw.endswith("\n") else ""))
    print('csp ok',csp.count('sha256-'),'inline hashes')
