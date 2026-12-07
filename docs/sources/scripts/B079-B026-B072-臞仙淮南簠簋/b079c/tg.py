Z="子丑寅卯辰巳午未申酉戌亥"; M=["正","二","三","四","五","六","七","八","九","十","十一","十二"]
dirs="午未申酉戌亥子丑寅卯辰巳"
print("| 月 | "+" | ".join("指"+d for d in dirs)+" |"); print("|---"*13+"|")
for m in range(1,13):
    print(f"| {M[m-1]} | "+" | ".join(Z[(Z.index(d)-3-m)%12] for d in dirs)+" |")
