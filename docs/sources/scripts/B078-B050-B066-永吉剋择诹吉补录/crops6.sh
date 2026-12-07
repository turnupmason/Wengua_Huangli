# usage: bash crops6.sh N   (N = grid page; left half)
N=$1; N1=$((N+1)); N2=$((N+2))
python render.py B066 $N $N 1.6 >/dev/null
python render.py B066 $N1 $N1 1.6 >/dev/null
python render.py B066 $N $N 5 crop=0.025,0.165,0.49,0.365
python render.py B066 $N $N 5 crop=0.025,0.735,0.49,0.935
python render.py B066 $N $N 5 crop=0.025,0.355,0.16,0.745
python render.py B066 $N $N 5 crop=0.355,0.355,0.49,0.745
python render.py B066 $N $N 4 crop=0.16,0.36,0.36,0.74
python render.py B066 $N1 $N1 4 crop=0.72,0.165,0.98,0.62
python render.py B066 $N1 $N1 4 crop=0.72,0.6,0.98,0.935
python render.py B066 $N1 $N1 3 crop=0.5,0.165,0.73,0.935
python render.py B066 $N1 $N1 4 crop=0.025,0.165,0.26,0.935
python render.py B066 $N1 $N1 4 crop=0.25,0.165,0.49,0.935
python render.py B066 $N2 $N2 4 crop=0.70,0.165,0.98,0.935
python render.py B066 $N2 $N2 4 crop=0.53,0.165,0.72,0.935
