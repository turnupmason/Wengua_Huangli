# usage: zz.sh page  -> three horizontal slices
p=$1; for r in "0.05 0.36" "0.34 0.65" "0.63 0.95"; do set -- $r; python -W ignore z2.py zhong $p 0.05 $1 0.95 $2 3 | sed 's/.*zoom/zoom/'; done
