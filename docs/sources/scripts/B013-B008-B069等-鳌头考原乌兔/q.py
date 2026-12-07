G="甲乙丙丁戊己庚辛壬癸";Z="子丑寅卯辰巳午未申酉戌亥"
S="虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫角亢氐房心尾箕斗牛女"
F=dict(zip(Z,"虛斗室女箕房角張鬼觜胃壁"))
gz=[G[i%10]+Z[i%12] for i in range(60)]
for k in range(7):
    print(k+1, S[(60*k)%28], [gz[d] for d in range(60) if S[(60*k+d)%28]==F[gz[d][1]]])
