# builds standalone/index.html: the wiki page with wiki_data.json inlined
import os, sys
here=os.path.dirname(os.path.abspath(__file__)); ver=sys.argv[1] if len(sys.argv)>1 else None
s=open(os.path.join(here,'index.html')).read(); data=open(os.path.join(here,'wiki_data.json')).read().replace('</','<\\/')
a="fetch('wiki_data.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{D=j;route()})"
assert a in s
s=s.replace(a,"Promise.resolve(JSON.parse(document.getElementById('wdata').textContent)).then(j=>{D=j;route()})")
s=s.replace("<script>\n{\nconst $=","<script type=\"application/json\" id=\"wdata\">"+data+"</script>\n<script>\n{\nconst $=",1)
if ver:
    import re
    pat=r'<b id="gver">v[\d.]+</b>'; new=f'<b id="gver">v{ver}</b>'
    s=re.sub(pat,new,s)
    src=os.path.join(here,'index.html'); t=open(src).read(); open(src,'w').write(re.sub(pat,new,t))   # keep the source page's version current too
os.makedirs(os.path.join(here,'standalone'),exist_ok=True); open(os.path.join(here,'standalone','index.html'),'w').write(s); print('wiki built', len(s))
