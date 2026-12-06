import sys, numpy as np
from PIL import Image
from scipy import ndimage
def cut(src, box, out, keep_bottom_pad=4):
    im=np.array(Image.open(src).convert('RGB').crop(box)).astype(int)
    mx=im.max(2); mn=im.min(2)
    bg=(mn>228)&((mx-mn)<26)            # 白っぽい背景
    lab,n=ndimage.label(bg)
    edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    flood=np.isin(lab,list(edge))
    fg=~flood
    lab2,n2=ndimage.label(fg)
    sizes=ndimage.sum(fg,lab2,range(1,n2+1))
    main=lab2==(np.argmax(sizes)+1)
    main=ndimage.binary_fill_holes(main)
    # ふちをなめらかに：1px ぼかしたアルファ
    a=ndimage.gaussian_filter(main.astype(float),0.7)
    a=np.clip((a-0.15)/0.7,0,1)
    rgba=np.dstack([im,(a*255).astype(int)]).astype(np.uint8)
    img=Image.fromarray(rgba,'RGBA')
    bb=img.getbbox(); img=img.crop(bb)
    # 正方形キャンバス（下ぞろえ）
    w,h=img.size; S=max(w,h)+8
    can=Image.new('RGBA',(S,S),(0,0,0,0)); can.paste(img,((S-w)//2,S-h-keep_bottom_pad),img)
    can=can.resize((224,224),Image.LANCZOS)
    can.save(out+'.webp',quality=88,method=6)
    return bb
cols=[190,485,775,1065,1355]
rows=[(180,412),(428,652)]
names=[['white','charcoal','calico','tabby','fluffy'],['black','orange','siamese','hachi','calico2']]
import os; os.makedirs('../assets/sprites',exist_ok=True)
for f in ['a','b']:
    for r,(y0,y1) in enumerate(rows):
        for c,x in enumerate(cols):
            bb=cut(f'source/{f}.png',(x-150,y0,x+150,y1),f'../assets/sprites/{names[r][c]}_{f}')
# タイトル用：丸まって眠る猫（左下）
cut('source/a.png',(62,775,330,975),'../assets/sprites/curl_a')
print('done')
