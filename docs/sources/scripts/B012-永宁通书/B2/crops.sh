Z="$(dirname "$0")/../zoom.py"
D=${B012_WORK:?设为草稿目录}
n=$1
for side in L R; do
 if [ $side = L ]; then x0=0.02; x1=0.51; else x0=0.49; x1=0.98; fi
 i=1
 for y in "0.04 0.25" "0.22 0.43" "0.40 0.61" "0.58 0.79" "0.76 0.98"; do
  python3 -X utf8 -P -E $Z $D/docx/img/d$n.jpeg $D/B2/d${n}${side}$i.png $x0 $y $x1 ${y#* } 4 2>/dev/null
  python3 -X utf8 -P -E $Z $D/docx/img/d$n.jpeg $D/B2/d${n}${side}$i.png $x0 ${y% *} $x1 ${y#* } 4
  i=$((i+1))
 done
done
