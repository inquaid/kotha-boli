import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BN_PATH = ROOT / "src" / "i18n" / "bn.json"
EN_PATH = ROOT / "src" / "i18n" / "en.json"


def main() -> int:
    bn = json.loads(BN_PATH.read_text(encoding="utf-8"))
    en = json.loads(EN_PATH.read_text(encoding="utf-8"))

    bn_keys = set(bn.keys())
    en_keys = set(en.keys())

    missing_in_en = sorted(bn_keys - en_keys)
    missing_in_bn = sorted(en_keys - bn_keys)
    empty_bn = sorted(k for k, v in bn.items() if not isinstance(v, str) or not v.strip())
    empty_en = sorted(k for k, v in en.items() if not isinstance(v, str) or not v.strip())

    if missing_in_en or missing_in_bn or empty_bn or empty_en:
        if missing_in_en:
            print("Missing in en.json:", missing_in_en)
        if missing_in_bn:
            print("Missing in bn.json:", missing_in_bn)
        if empty_bn:
            print("Empty values in bn.json:", empty_bn)
        if empty_en:
            print("Empty values in en.json:", empty_en)
        return 1

    print(f"i18n parity OK: {len(bn_keys)} keys verified across bn.json and en.json.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
