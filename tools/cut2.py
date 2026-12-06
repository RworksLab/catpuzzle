import numpy as np
from PIL import Image
from scipy import ndimage
def cut(src, box, out, size=224, pad=4):
    im=np.array(Image.open(src).convert('RGB').crop(box)).astype(int)
    mx=im.max(2); mn=im.min(2)
    bg=(mn>226)&((mx-mn)<28)
    lab,n=ndimage.label(bg)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    fg=~np.isin(lab,list(edge))
    lab2,n2=ndimage.label(fg)
    sizes=ndimage.sum(fg,lab2,range(1,n2+1))
    keep=[i+1 for i,s in enumerate(sizes) if s>=0.04*sizes.max()]
    main=ndimage.binary_fill_holes(np.isin(lab2,keep))
    a=ndimage.gaussian_filter(main.astype(float),0.7); a=np.clip((a-0.15)/0.7,0,1)
    img=Image.fromarray(np.dstack([im,(a*255).astype(int)]).astype(np.uint8),'RGBA')
    img=img.crop(img.getbbox()); w,h=img.size; S=max(w,h)+8
    can=Image.new('RGBA',(S,S),(0,0,0,0)); can.paste(img,((S-w)//2,S-h-pad),img)
    can=can.resize((size,size),Image.LANCZOS); can.save(out+'.webp',quality=88,method=6)
B={'nori_s':(25,90,345,375),'wata_a':(350,90,655,375),'fireplace':(655,60,920,370),'shelf':(935,35,1210,380),'window':(1230,70,1525,365),
'clock':(20,410,250,685),'lamp':(275,410,475,670),'plant':(495,405,715,670),'catbed':(730,435,1010,670),'donut':(1015,490,1275,670),'heater':(1280,410,1525,665),
'canopy':(15,700,350,980),'catrug':(365,770,675,960),'stand':(700,700,920,975),'banner':(935,695,1155,965),'bear':(1160,730,1350,980),'mobile':(1360,695,1505,960)}
for k,b in B.items(): cut('source/c.png',b,'../assets/sprites/'+k)
W=Image.new('RGBA',(9*120,250),(60,50,100,255))
for i,k in enumerate(B):
    im=Image.open('../assets/sprites/'+k+'.png').resize((112,112)); W.paste(im,((i%9)*120,(i//9)*125),im)
W.save('sheet2.png')
