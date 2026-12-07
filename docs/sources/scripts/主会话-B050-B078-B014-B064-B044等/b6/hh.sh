# hh.sh PAGE -> png/KX_pNNNN_R.png (right half) and _L.png (left half) at 3.4x
cd "$(dirname "$0")"
for p in "$@"; do
 PYTHONIOENCODING=utf-8 python crop.py KX $p 3.4 0.5 0.93 0.05 0.94 >/dev/null && mv png/KX_p0${p}_c.png png/KX_p0${p}_R.png
 PYTHONIOENCODING=utf-8 python crop.py KX $p 3.4 0.07 0.52 0.05 0.94 >/dev/null && mv png/KX_p0${p}_c.png png/KX_p0${p}_L.png
done; echo done
