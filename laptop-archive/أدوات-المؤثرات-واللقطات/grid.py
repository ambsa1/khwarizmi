import sys
from PIL import Image
files, out, cols, w = sys.argv[1].split(','), sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
ims = [Image.open(f) for f in files]; ims = [i.resize((w, int(i.height * w / i.width))) for i in ims]
h = max(i.height for i in ims); rows = (len(ims) + cols - 1) // cols
g = Image.new('RGB', (cols * w, rows * h), 'white')
for k, i in enumerate(ims): g.paste(i, ((k % cols) * w, (k // cols) * h))
g.save(out)
