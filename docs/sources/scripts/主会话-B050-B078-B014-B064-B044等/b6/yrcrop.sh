# yrcrop.sh PAGE SIDE(r|l) -> crops half page
p=$1; s=$2
if [ "$s" = r ]; then python crop.py KX $p 2.0 0.45 0.92 0.08 0.86; else python crop.py KX $p 2.0 0.08 0.52 0.08 0.86; fi >/dev/null
