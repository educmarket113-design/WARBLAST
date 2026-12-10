# Planche jouable du Roi des Abysses (22 vignettes de 256 px, vue de face) tirée de img/roi_abysses_sheet.png
from PIL import Image
src=Image.open('img/roi_abysses_sheet.png').convert('RGBA'); CW,CH=246,241
SRC=[0,1,2,3, 4,5,6,7, 11,12,13, 14,15,16, 17,18,19, 20,21,22, 23, 24]   # idle, marche, cimeterre, rayon, colonnes, spectres, touché, marée
out=Image.new('RGBA',(256*len(SRC),256),(0,0,0,0))
for i,fr in enumerate(SRC):
    col,row=fr%10,fr//10   # vue 0 = de face
    out.paste(src.crop((col*CW,row*CH,col*CW+CW,row*CH+CH)),(i*256+5,12))
out.save('img/roi_ab_sheet.png'); print(out.size)
