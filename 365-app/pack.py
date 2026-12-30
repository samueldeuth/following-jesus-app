"""Packs followingjesus.com/365 for the 365 Days phone app.
Netlify runs this on every publish. If /365 changed, phones get the change on their own:
no App Store build, nothing extra to upload. If nothing changed, phones download nothing.
  python3 365-app/pack.py            on Netlify: writes the zip and update.json
  python3 365-app/pack.py <folder>   writes the same files into a folder (for an App Store build)
"""
import hashlib,json,os,re,subprocess,sys,tempfile,time,urllib.request,zipfile
A=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(A)
SITE='https://followingjesus.com';NATIVE=1   # lowest app version that can use this page: 1 = app 1.0, 2 = app 1.1
def rd(*p):
    with open(os.path.join(*p),'rb') as f:return f.read()
def page():
    h=rd(R,'journal.html').decode()
    def sub(p,t):
        nonlocal h
        h,n=re.subn(p,lambda m:t,h,flags=re.S)
        if n!=1:raise SystemExit('365 app: journal.html changed near %r, found %d times. Phones keep the page they have.'%(p,n))
    h=re.sub(r'<link rel="preconnect"[^>]*>\n?','',h);h=re.sub(r'<link rel="canonical"[^>]*>\n?','',h)
    sub(r'<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>','<link rel="stylesheet" href="/fonts.css">')
    sub(r'<script src="https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js[^>]*></script>','<script src="/capacitor.js"></script><script>window.V365={v:%V%,native:1}</script><script src="/native.js"></script><script src="/supabase.js"></script>')
    for need in('window.FJ365=','window.D365','id="app"'):
        if need not in h:raise SystemExit('365 app: journal.html is missing %r. Phones keep the page they have.'%need)
    for i,s in enumerate(re.findall(r'<script>(.*?)</script>',h,re.S)):
        with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False) as f:f.write(s.replace('%V%','1'))
        try:r=subprocess.run(['node','--check',f.name],capture_output=True,text=True)
        except FileNotFoundError:break
        if r.returncode:raise SystemExit('365 app: a script in journal.html has a mistake. Phones keep the page they have.\n'+r.stderr[:600])
    return h
def files():
    F={'index.html':page().encode(),'journal-content.json':rd(R,'journal-content.json'),'bible.json':rd(R,'assets/bible/bsb-search.json')}
    json.loads(F['journal-content.json']);json.loads(F['bible.json'])
    for d,to in((os.path.join(A,'kit'),''),(os.path.join(R,'assets/journal'),'assets/journal/')):
        for b,_,ns in os.walk(d):
            for n in ns:
                if n.startswith('.'):continue
                p=os.path.join(b,n);F[to+os.path.relpath(p,d).replace(os.sep,'/')]=rd(p)
    return F
def main():
    F=files();H=hashlib.sha256()
    for n in sorted(F):H.update(n.encode()+b'\0'+hashlib.sha256(F[n]).digest())
    src=H.hexdigest();v=int(time.strftime('%y%m%d%H%M',time.gmtime()))
    try:
        q=urllib.request.Request(SITE+'/365-app/update.json?t=%d'%time.time(),headers={'User-Agent':'365-pack'})
        live=json.load(urllib.request.urlopen(q,timeout=15))
        if live.get('src')==src:v=live['v']       # nothing new: same number, so no phone downloads it again
        else:v=max(v,live['v']+1)
    except Exception as e:print('365 app: could not read the live version:',e)
    F['index.html']=F['index.html'].replace(b'%V%',str(v).encode())
    if len(sys.argv)>1:
        for n in F:
            p=os.path.join(sys.argv[1],n);os.makedirs(os.path.dirname(p),exist_ok=True)
            with open(p,'wb') as f:f.write(F[n])
        print('365 app: version',v,'written to',sys.argv[1]);return
    z=os.path.join(A,'%d.zip'%v)
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as o:
        for n in sorted(F):o.writestr(zipfile.ZipInfo(n,(2027,1,1,0,0,0)),F[n],zipfile.ZIP_DEFLATED)
    with open(z,'rb') as f:s=hashlib.sha256(f.read()).hexdigest()
    with open(os.path.join(A,'update.json'),'w') as f:json.dump({'v':v,'native':NATIVE,'url':SITE+'/365-app/%d.zip'%v,'sum':s,'src':src},f)
    print('365 app: version',v,'ready,',os.path.getsize(z)//1024,'KB')
main()
