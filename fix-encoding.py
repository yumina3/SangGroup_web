import re, pathlib, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

TARGETS = []
for base in ["src/components/site", "src/lib/site", "src/app/(site)"]:
    TARGETS += [p for p in pathlib.Path(base).rglob("*") if p.suffix in {".js", ".jsx", ".css"}]

# Urutan penting: pola terpanjang lebih dulu.
FIXES = [
    ("\u00e2\u0080\u009d", "\u201d"),
    ("\u00e2\u0080\u009c", "\u201c"),
    ("\u00e2\u0080\u0099", "\u2019"),
    ("\u00e2\u0080\u0098", "\u2018"),
    ("\u00e2\u0080\u0093", "\u2013"),
    ("\u00e2\u0080\u0094", "\u2014"),
    ("\u00e2\u0080\u00a2", "\u2022"),
    ("\u00e2\u0086\u0092", "\u2192"),
    ("\u00e2\u0086\u0090", "\u2190"),
    ("\u00e2\u0089\u00a5", "\u2265"),
    ("\u00c2\u00b2", "\u00b2"),
    ("\u00c2\u00b0", "\u00b0"),
    ("\u00c2\u00b7", "\u00b7"),
    ("\u00c2\u00a9", "\u00a9"),
    ("\u00c2\u00a0", " "),
]

report = []
for path in TARGETS:
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-8")
        had_bom = raw.startswith(b"\xef\xbb\xbf")
        if had_bom:
            text = text.lstrip("\ufeff")
    except UnicodeDecodeError:
        text = raw.decode("cp1252")

    original = text
    # 1) Betulkan mojibake yang terbentuk dari UTF-8 yang dibaca sebagai cp1252.
    for bad, good in FIXES:
        text = text.replace(bad, good)
    # 2) Sisa pola generik: Â/â diikuti byte kontrol-tinggi -> coba pulihkan via latin-1.
    def try_fix(m):
        chunk = m.group(0)
        try:
            return chunk.encode("cp1252").decode("utf-8")
        except Exception:
            return chunk
    text = re.sub(r"[\u00c2\u00e2][\u0080-\u00bf]{1,2}", try_fix, text)

    if text != original:
        path.write_bytes(text.encode("utf-8"))
        report.append(str(path))

print(f"diperbaiki: {len(report)} file")
for r in report:
    print(" ", r)
