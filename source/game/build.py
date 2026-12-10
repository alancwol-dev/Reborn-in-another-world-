import glob, os
here = os.path.dirname(os.path.abspath(__file__))
js = "\n".join(open(f).read() for f in sorted(glob.glob(os.path.join(here, "src", "*.js"))))
html = open(os.path.join(here, "template.html")).read().replace("/*__GAME__*/", js)
os.makedirs(os.path.join(here, "dist"), exist_ok=True)
open(os.path.join(here, "dist", "index.html"), "w").write(html)
print("built", len(html), "bytes")
