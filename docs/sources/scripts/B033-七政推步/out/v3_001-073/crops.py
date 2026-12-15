from PIL import Image
import os; root=os.environ.get("B033_SCRATCH", "./")  # 草稿区根目录（含 img/、out/），原 Windows 临时目录已改为参数
for p in range(2,74):
    im=Image.open(root+f"img/v3_p{p:03d}.png")
    for tag,box in (("R",(360,85,700,950)),("L",(75,85,415,950))):
        c=im.crop(box); c=c.resize((int(c.width*1.75),int(c.height*1.75)),Image.LANCZOS)
        c.save(root+f"out/v3_001-073/crops/p{p:03d}{tag}.png")
