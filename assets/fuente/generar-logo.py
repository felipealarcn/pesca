"""Logo de Pesca v3: ichthys clásico (dos arcos que se cruzan), blanco sobre azul. Uso: python3 generar-logo.py <carpeta_icons>"""
import sys, os
from PIL import Image, ImageDraw
BG, FG = "#1F5FBF", "#FFFFFF"
SW = 30
DX = -6  # centrado óptico
A = ((106,176),(250,376),(414,256))   # arco que baja desde arriba-izquierda hasta la nariz
B = ((106,336),(250,136),(414,256))   # arco que sube desde abajo-izquierda hasta la nariz
def q(p,t):
    a,b,c=p; return tuple((1-t)**2*a[i]+2*t*(1-t)*b[i]+t*t*c[i] for i in (0,1))
def svg(rx=112):
    ps="".join(f'<path d="M{p[0][0]+DX} {p[0][1]} Q{p[1][0]+DX} {p[1][1]} {p[2][0]+DX} {p[2][1]}" fill="none" stroke="{FG}" stroke-width="{SW}" stroke-linecap="round"/>' for p in (A,B))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="{rx}" fill="{BG}"/>{ps}</svg>'
def png(size,path):
    S=4*size; k=S/512; im=Image.new("RGB",(S,S),BG); d=ImageDraw.Draw(im); r=SW*k/2
    for p in (A,B):
        for t in range(1601):
            x,y=q(p,t/1600); x=(x+DX)*k; y*=k; d.ellipse([x-r,y-r,x+r,y+r],fill=FG)
    im.resize((size,size),Image.LANCZOS).save(path)
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
open(f"{out}/icon-v3.svg","w").write(svg())
png(512,f"{out}/icon-v3-512.png"); png(192,f"{out}/icon-v3-192.png"); png(180,f"{out}/ios-v3.png")
print("ok")
