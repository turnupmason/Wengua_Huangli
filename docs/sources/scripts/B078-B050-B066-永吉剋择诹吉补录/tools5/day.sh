# day.sh N  —— 一日所需全部放大图：N=十二月格所在 PDF 页
cd "C:/Users/wtmas/AppData/Local/Temp/claude/cf4665f0e9d72d39/b298627d-2a52-45cc-a590-c718f4aeb48e/scratchpad"
N=$1; M=$((N+1)); P=$((N+2))
python render.py B066 $N $N 4.5 crop=0.03,0.17,0.48,0.37
python render.py B066 $N $N 4.5 crop=0.03,0.36,0.48,0.74
python render.py B066 $N $N 4.5 crop=0.03,0.74,0.48,0.93
python render.py B066 $M $M 4.5 crop=0.73,0.17,0.97,0.56
python render.py B066 $M $M 4.5 crop=0.73,0.55,0.97,0.93
python render.py B066 $M $M 4 crop=0.52,0.17,0.75,0.93
python render.py B066 $M $M 4 crop=0.25,0.17,0.5,0.93
python render.py B066 $M $M 4 crop=0.03,0.17,0.26,0.93
python render.py B066 $P $P 4 crop=0.74,0.17,0.97,0.93
python render.py B066 $P $P 4 crop=0.53,0.17,0.75,0.93
