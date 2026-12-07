from PIL import Image
root="C:/Users/wtmas/AppData/Local/Temp/claude/23cce50e7300596f/55dd597d-0307-489a-884c-d2733882d7a6/scratchpad/"
for p in range(2,74):
    im=Image.open(root+f"img/v3_p{p:03d}.png")
    for tag,box in (("R",(360,85,700,950)),("L",(75,85,415,950))):
        c=im.crop(box); c=c.resize((int(c.width*1.75),int(c.height*1.75)),Image.LANCZOS)
        c.save(root+f"out/v3_001-073/crops/p{p:03d}{tag}.png")
