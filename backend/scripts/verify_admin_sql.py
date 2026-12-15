"""Verify backend/sql/create_admin.sql holds an scrypt hash that matches 'adminadmin'.

Uses only the standard library and mirrors app.auth.verify_password exactly
(scrypt, n=2**14, r=8, p=1, salt stored as text), so it runs without FastAPI installed.
"""

import hashlib
import hmac
import re
from pathlib import Path


def verify_password(password: str, stored_hash: str) -> bool:
    scheme, salt, expected_hex = stored_hash.split("$", 2)
    if scheme != "scrypt":
        return False
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=2**14,
        r=8,
        p=1,
    )
    return hmac.compare_digest(digest.hex(), expected_hex)


sql = Path(__file__).resolve().parent.parent / "sql" / "create_admin.sql"
match = re.search(r"'(scrypt\$[^']+)'", sql.read_text(encoding="utf-8"))
assert match, "no scrypt hash found in create_admin.sql"
print("adminadmin accepted:", verify_password("adminadmin", match.group(1)))
print("admin123 accepted:  ", verify_password("admin123", match.group(1)))
