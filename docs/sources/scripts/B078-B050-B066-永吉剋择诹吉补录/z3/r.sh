# usage: r.sh GRIDPAGE  -> renders grid crops of page N (left half), N+1 both halves, N+2 right half
cd "C:/Users/wtmas/AppData/Local/Temp/claude/cf4665f0e9d72d39/b298627d-2a52-45cc-a590-c718f4aeb48e/scratchpad/"
N=$1; A=$((N+1)); B=$((N+2))
for c in 0.0,0.17,0.5,0.37 0.0,0.36,0.5,0.75 0.0,0.73,0.5,0.95; do python render.py B066 $N $N 4.5 crop=$c; done
python render.py B066 $A $A 3.6 crop=0.5,0.15,1.0,0.95
python render.py B066 $A $A 3.6 crop=0.0,0.15,0.5,0.95
python render.py B066 $B $B 3.6 crop=0.5,0.15,1.0,0.95
