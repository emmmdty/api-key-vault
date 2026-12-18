#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""API Key Vault 核心：数据模型、加密和本地存储。

这个模块不依赖 GUI，可单独运行自检。
"""

from __future__ import annotations

import base64
import binascii
import hmac
import json
import os
import re
import shutil
import sys
import tempfile
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt

APP_TITLE = "API Key Vault"
APP_VERSION = "1.0.0"
APP_DATA_DIR_NAME = "ApiKeyVault"
VAULT_FORMAT_VERSION = 1
CIPHER_NAME = "AES-256-GCM"
KDF_NAME = "scrypt"
AAD = b"api-key-vault:v1"
DEFAULT_KDF = {"n": 1 << 15, "r": 8, "p": 1}  # 约 32 MB 内存，解锁约 0.1 秒
SALT_SIZE = 16
NONCE_SIZE = 12
MIN_PASSWORD_LEN = 8
CLIPBOARD_CLEAR_SECONDS = 30
IDLE_LOCK_SECONDS = 5 * 60


def app_data_dir() -> Path:
    base = os.environ.get("APPDATA")
    if base:
        return Path(base) / APP_DATA_DIR_NAME
    return Path.home() / f".{APP_DATA_DIR_NAME.lower()}"


def default_vault_path() -> Path:
    override = os.environ.get("API_KEY_VAULT_PATH", "").strip()
    if override:
        return Path(override).expanduser()
    return app_data_dir() / "vault.bin"


class VaultError(Exception):
    """保险库相关错误的基类。"""


class VaultCorrupt(VaultError):
    """文件损坏或格式不受支持。"""


class WrongPassword(VaultError):
    """主密码错误（也可能是密文被破坏）。"""


class VaultNotFound(VaultError):
    """找不到保险库文件。"""


def utc_now_str() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def format_local_time(value: str) -> str:
    try:
        moment = datetime.fromisoformat(value)
        if moment.tzinfo is None:
            moment = moment.replace(tzinfo=timezone.utc)
        return moment.astimezone().strftime("%Y-%m-%d %H:%M")
    except (TypeError, ValueError):
        return value or ""


def _b64e(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _b64d(value: Any, what: str) -> bytes:
    if not isinstance(value, str):
        raise VaultCorrupt(f"{what}格式错误。")
    try:
        return base64.b64decode(value.encode("ascii"), validate=True)
    except (ValueError, binascii.Error, UnicodeEncodeError) as exc:
        raise VaultCorrupt(f"{what}格式错误。") from exc


def derive_key(password: str, salt: bytes, params: dict[str, int]) -> bytes:
    return Scrypt(
        salt=salt,
        length=32,
        n=params["n"],
        r=params["r"],
        p=params["p"],
    ).derive(password.encode("utf-8"))


def _parse_kdf(raw: Any) -> tuple[bytes, dict[str, int]]:
    if not isinstance(raw, dict) or raw.get("name") != KDF_NAME:
        raise VaultCorrupt("保险库使用了不支持的密钥派生格式。")
    try:
        n = int(raw["n"])
        r = int(raw["r"])
        p = int(raw["p"])
    except (KeyError, TypeError, ValueError) as exc:
        raise VaultCorrupt("保险库的密钥派生参数损坏。") from exc
    salt = _b64d(raw.get("salt"), "盐值")

    if n < 1 << 12 or n > 1 << 20 or (n & (n - 1)) != 0:
        raise VaultCorrupt("scrypt 参数 n 不合法。")
    if not 1 <= r <= 16 or not 1 <= p <= 4:
        raise VaultCorrupt("scrypt 参数不合法。")
    if n * r > 1 << 21:
        raise VaultCorrupt("scrypt 参数超出安全上限。")
    if not 8 <= len(salt) <= 64:
        raise VaultCorrupt("盐值长度不合法。")
    return salt, {"n": n, "r": r, "p": p}


def filter_entries(entries: list["Entry"], query: str) -> list["Entry"]:
    query = query.strip().casefold()
    if not query:
        return list(entries)
    return [entry for entry in entries if query in entry.search_blob()]


def mask_secret(secret: str) -> str:
    """只暴露首尾字符，中间用固定长度掩码代替。"""
    if not secret:
        return ""
    length = len(secret)
    if length <= 4:
        return "•" * 8
    if length <= 8:
        return secret[:1] + "•" * 6 + secret[-1:]
    head = min(6, max(2, length // 4))
    tail = min(4, max(2, length // 6))
    if head + tail >= length:
        head = max(1, length // 2 - 1)
        tail = max(1, length - head - 1)
    return secret[:head] + "•" * 8 + secret[-tail:]


_IMPORT_STRONG_PATTERNS = [
    re.compile(r"^(?P<name>[^\t]+?)\t+(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s*[|｜]\s*(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s*[:：]\s*(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s*[=＝]\s*(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s*[;；]\s*(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s+[,，]\s+(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s+[—–-]+\s+(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s*。\s*(?P<secret>.+)$"),
    re.compile(r"^(?P<name>.+?)\s*[.．]\s+(?P<secret>.+)$"),
]

_IMPORT_BARE_SEPARATOR = re.compile(r"[—–\-.．]")


def _split_import_line(line: str) -> tuple[str, str] | None:
    for pattern in _IMPORT_STRONG_PATTERNS:
        match = pattern.match(line)
        if match:
            name = match.group("name").strip()
            secret = match.group("secret").strip()
            if name and secret:
                return name, secret

    # 没有空格/明确分隔符时，允许“名称-密钥”“名称.密钥”这种写法。
    # 取最靠前的裸分隔符，并限制左侧至少 3 个字符，避免把单独的
    # sk-... 误拆成名字和密钥。
    match = _IMPORT_BARE_SEPARATOR.search(line)
    if match:
        name = line[: match.start()].strip()
        if len(name) < 3:
            return None
        end = match.end()
        while end < len(line) and line[end] in "—–-.．":
            end += 1
        secret = line[end:].strip()
        if secret:
            return name, secret
    return None


def parse_import_text(text: str) -> tuple[list[dict[str, str | int]], list[dict[str, str | int]]]:
    """解析“名称 + 分隔符 + API Key”的批量文本。

    返回 (可导入项, 错误项)。可导入项包含明文 secret（仅后端使用），
    对外预览时只使用其中的 preview 字段。
    """
    items: list[dict[str, str | int]] = []
    errors: list[dict[str, str | int]] = []
    for line_number, raw_line in enumerate(text.splitlines(), 1):
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        split = _split_import_line(line)
        if split is None:
            errors.append(
                {"line": line_number, "message": "未找到名称与密钥的分隔符"}
            )
            continue
        name, secret = split
        if not name or not secret:
            errors.append({"line": line_number, "message": "名称或密钥为空"})
            continue
        if len(name) > 200:
            errors.append({"line": line_number, "message": "名称太长"})
            continue
        if len(secret) > 200_000:
            errors.append({"line": line_number, "message": "密钥太长"})
            continue
        items.append(
            {
                "line": line_number,
                "name": name,
                "secret": secret,
                "preview": mask_secret(secret),
            }
        )
    return items, errors


@dataclass
class Entry:
    name: str
    alias: str = ""
    provider_id: str = ""
    plan_id: str = ""
    secret: str = ""
    service: str = ""
    username: str = ""
    url: str = ""
    base_url: str = ""
    base_url_anthropic: str = ""
    notes: str = ""
    tags: list[str] = field(default_factory=list)
    id: str = field(default_factory=lambda: uuid.uuid4().hex)
    created_at: str = field(default_factory=utc_now_str)
    updated_at: str = field(default_factory=utc_now_str)

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "alias": self.alias,
            "provider_id": self.provider_id,
            "plan_id": self.plan_id,
            "secret": self.secret,
            "service": self.service,
            "username": self.username,
            "url": self.url,
            "base_url": self.base_url,
            "base_url_anthropic": self.base_url_anthropic,
            "notes": self.notes,
            "tags": list(self.tags),
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }

    @classmethod
    def from_dict(cls, raw: Any) -> "Entry":
        if not isinstance(raw, dict):
            raise VaultCorrupt("保险库中的记录格式错误。")

        def text(key: str) -> str:
            value = raw.get(key, "")
            return value if isinstance(value, str) else ""

        raw_tags = raw.get("tags", [])
        tags = [tag for tag in raw_tags if isinstance(tag, str)] if isinstance(raw_tags, list) else []
        return cls(
            name=text("name") or "未命名",
            alias=text("alias"),
            provider_id=text("provider_id"),
            plan_id=text("plan_id"),
            secret=text("secret"),
            service=text("service"),
            username=text("username"),
            url=text("url"),
            base_url=text("base_url"),
            base_url_anthropic=text("base_url_anthropic"),
            notes=text("notes"),
            tags=tags,
            id=text("id") or uuid.uuid4().hex,
            created_at=text("created_at") or utc_now_str(),
            updated_at=text("updated_at") or utc_now_str(),
        )

    def search_blob(self) -> str:
        # 有意不搜索 secret。
        return "\n".join(
            [self.name, self.alias, self.service, self.username, self.url, self.base_url, self.base_url_anthropic, " ".join(self.tags), self.notes]
        ).casefold()


def _atomic_write(path: Path, data: bytes) -> None:
    """先写临时文件再原子替换，并在替换前保留上一版 .bak。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        backup = path.with_name(path.name + ".bak")
        try:
            shutil.copy2(path, backup)
        except OSError:
            pass

    fd, temp_name = tempfile.mkstemp(prefix=".vault-", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_name, path)
    except BaseException:
        try:
            os.unlink(temp_name)
        except OSError:
            pass
        raise


def clean_ui_prefs(raw: Any) -> dict[str, Any]:
    """只保留已知的界面偏好，避免把任意结构写进保险库。"""
    if not isinstance(raw, dict):
        return {}
    prefs: dict[str, Any] = {}
    width = raw.get("list_width")
    if isinstance(width, (int, float)) and not isinstance(width, bool):
        width = int(width)
        if 200 <= width <= 800:
            prefs["list_width"] = width
    return prefs


class Vault:
    """内存中的保险库；save() 时重新加密整个文件。"""

    def __init__(
        self,
        path: Path,
        entries: list[Entry],
        key: bytes,
        salt: bytes,
        kdf: dict[str, int],
        hint: str = "",
        ui: dict[str, Any] | None = None,
    ) -> None:
        self.path = Path(path)
        self.entries = entries
        self.key = key
        self.salt = salt
        self.kdf = dict(kdf)
        self.hint = hint
        self.ui = clean_ui_prefs(ui or {})

    @classmethod
    def create(cls, path: Path, password: str, hint: str = "") -> "Vault":
        if len(password) < MIN_PASSWORD_LEN:
            raise ValueError(f"主密码至少需要 {MIN_PASSWORD_LEN} 个字符。")
        salt = os.urandom(SALT_SIZE)
        key = derive_key(password, salt, DEFAULT_KDF)
        vault = cls(Path(path), [], key, salt, dict(DEFAULT_KDF), hint.strip(), {})
        vault.save()
        return vault

    @classmethod
    def open(cls, path: Path, password: str) -> "Vault":
        path = Path(path)
        try:
            raw = path.read_bytes()
        except FileNotFoundError as exc:
            raise VaultNotFound(f"找不到保险库文件：\n{path}") from exc
        except OSError as exc:
            raise VaultError(f"无法读取保险库文件：\n{exc}") from exc

        if len(raw) > 64 * 1024 * 1024:
            raise VaultCorrupt("保险库文件异常大，已拒绝读取。")
        try:
            envelope = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise VaultCorrupt("保险库文件已损坏（不是有效的 JSON）。") from exc
        if not isinstance(envelope, dict) or envelope.get("app") != "api-key-vault":
            raise VaultCorrupt("这个文件不是 API Key Vault 保险库。")
        if envelope.get("version") != VAULT_FORMAT_VERSION:
            raise VaultCorrupt("保险库版本不受支持。")

        salt, kdf = _parse_kdf(envelope.get("kdf"))
        cipher = envelope.get("cipher")
        if not isinstance(cipher, dict) or cipher.get("name") != CIPHER_NAME:
            raise VaultCorrupt("保险库使用了不支持的加密算法。")
        nonce = _b64d(cipher.get("nonce"), "nonce")
        if len(nonce) != NONCE_SIZE:
            raise VaultCorrupt("nonce 长度不合法。")
        encrypted = _b64d(envelope.get("data"), "密文")

        key = derive_key(password, salt, kdf)
        try:
            plaintext = AESGCM(key).decrypt(nonce, encrypted, AAD)
        except InvalidTag as exc:
            raise WrongPassword("主密码错误，或文件已损坏。") from exc

        try:
            payload = json.loads(plaintext.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise VaultCorrupt("保险库内容无法解析。") from exc
        if not isinstance(payload, dict) or payload.get("version") != VAULT_FORMAT_VERSION:
            raise VaultCorrupt("保险库内容版本不受支持。")
        raw_entries = payload.get("entries")
        if not isinstance(raw_entries, list):
            raise VaultCorrupt("保险库中的记录列表格式错误。")

        entries = [Entry.from_dict(item) for item in raw_entries]
        seen: set[str] = set()
        for entry in entries:
            if entry.id in seen:
                entry.id = uuid.uuid4().hex
            seen.add(entry.id)

        hint = envelope.get("hint", "")
        if not isinstance(hint, str):
            hint = ""
        return cls(path, entries, key, salt, kdf, hint, payload.get("ui"))

    def save(self) -> None:
        payload = {
            "version": VAULT_FORMAT_VERSION,
            "entries": [entry.to_dict() for entry in self.entries],
            "ui": self.ui,
        }
        plaintext = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        nonce = os.urandom(NONCE_SIZE)
        encrypted = AESGCM(self.key).encrypt(nonce, plaintext, AAD)
        envelope = {
            "app": "api-key-vault",
            "version": VAULT_FORMAT_VERSION,
            "kdf": {
                "name": KDF_NAME,
                "n": self.kdf["n"],
                "r": self.kdf["r"],
                "p": self.kdf["p"],
                "salt": _b64e(self.salt),
            },
            "cipher": {"name": CIPHER_NAME, "nonce": _b64e(nonce)},
            "hint": self.hint,
            "updated_at": utc_now_str(),
            "data": _b64e(encrypted),
        }
        _atomic_write(
            self.path,
            json.dumps(envelope, ensure_ascii=False, indent=2).encode("utf-8"),
        )

    def verify_password(self, password: str) -> bool:
        try:
            candidate = derive_key(password, self.salt, self.kdf)
        except (ValueError, MemoryError):
            return False
        return hmac.compare_digest(candidate, self.key)

    def change_password(self, new_password: str, hint: str | None = None) -> None:
        if len(new_password) < MIN_PASSWORD_LEN:
            raise ValueError(f"主密码至少需要 {MIN_PASSWORD_LEN} 个字符。")

        old_state = (self.key, self.salt, self.kdf, self.hint)
        salt = os.urandom(SALT_SIZE)
        try:
            self.key = derive_key(new_password, salt, DEFAULT_KDF)
            self.salt = salt
            self.kdf = dict(DEFAULT_KDF)
            if hint is not None:
                self.hint = hint.strip()
            self.save()
        except BaseException:
            self.key, self.salt, self.kdf, self.hint = old_state
            raise


def read_hint(path: Path) -> str:
    """解锁前读取明文提示（仅用于登录界面）。"""
    try:
        envelope = json.loads(Path(path).read_text(encoding="utf-8"))
        if isinstance(envelope, dict):
            hint = envelope.get("hint", "")
            return hint if isinstance(hint, str) else ""
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        pass
    return ""


def _ensure_utf8_stdio() -> None:
    """非中文区域的控制台默认 cp1252 等编码，直接打印中文自检结果会报编码错误。"""
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if reconfigure is None:
            continue
        try:
            reconfigure(encoding="utf-8", errors="replace")
        except (OSError, ValueError):
            pass


def run_selftest() -> None:
    _ensure_utf8_stdio()
    import tempfile as _tempfile

    with _tempfile.TemporaryDirectory() as tmp:
        vault_path = Path(tmp) / "vault.bin"
        password = "correct horse battery staple"
        hint = "常用的那句"

        vault = Vault.create(vault_path, password, hint=hint)
        vault.entries.append(
            Entry(
                name="OpenAI",
                alias="个人凭据 A1",
                provider_id="openai",
                plan_id="api",
                service="OpenAI",
                secret="sk-test-🌍-秘密",
                username="me@example.com",
                url="https://platform.openai.com/api-keys",
                base_url="https://api.openai.com/v1",
                base_url_anthropic="https://api.anthropic.com/v1",
                notes="第一行\n第二行",
                tags=["AI", "生产"],
            )
        )
        vault.entries.append(
            Entry(name="GitHub Token", service="GitHub", secret="ghp_abcdef", tags=["dev"])
        )
        vault.ui = {"list_width": 400}
        vault.save()

        raw = vault_path.read_bytes()
        assert b"sk-test" not in raw
        assert "秘密".encode("utf-8") not in raw
        assert password.encode("utf-8") not in raw

        try:
            Vault.open(vault_path, "wrong-password")
        except WrongPassword:
            pass
        else:
            raise AssertionError("错误密码竟然解锁成功")

        reopened = Vault.open(vault_path, password)
        assert reopened.hint == hint
        assert reopened.ui == {"list_width": 400}
        assert len(reopened.entries) == 2
        assert reopened.entries[0].secret == "sk-test-🌍-秘密"
        assert reopened.entries[0].tags == ["AI", "生产"]
        assert reopened.entries[0].notes == "第一行\n第二行"
        assert reopened.entries[0].base_url == "https://api.openai.com/v1"
        assert reopened.entries[0].base_url_anthropic == "https://api.anthropic.com/v1"
        assert reopened.entries[0].alias == "个人凭据 A1"
        assert reopened.entries[0].provider_id == "openai"
        assert reopened.entries[0].plan_id == "api"
        assert reopened.verify_password(password)
        assert not reopened.verify_password("nope")
        assert filter_entries(reopened.entries, "github")
        assert filter_entries(reopened.entries, "api.openai.com")
        assert not filter_entries(reopened.entries, "no-such-entry")

        reopened.entries[1].notes = "更新后的备注"
        reopened.save()
        assert Vault.open(vault_path, password).entries[1].notes == "更新后的备注"
        assert vault_path.with_name("vault.bin.bak").exists()

        reopened.change_password("another master password", hint="新提示")
        try:
            Vault.open(vault_path, password)
        except WrongPassword:
            pass
        else:
            raise AssertionError("旧密码修改后仍可用")

        latest = Vault.open(vault_path, "another master password")
        assert latest.hint == "新提示"
        assert latest.ui == {"list_width": 400}
        assert latest.entries[1].notes == "更新后的备注"

        envelope = json.loads(vault_path.read_text(encoding="utf-8"))
        envelope["data"] = envelope["data"][:-8] + "AAAAAAA="
        tampered_path = Path(tmp) / "tampered.bin"
        tampered_path.write_text(json.dumps(envelope), encoding="utf-8")
        try:
            Vault.open(tampered_path, "another master password")
        except (WrongPassword, VaultCorrupt):
            pass
        else:
            raise AssertionError("篡改后的保险库竟然可以打开")

        # 掩码与批量导入解析
        masked = mask_secret("sk-proj-1234567890abcdef")
        assert masked.startswith("sk-pro")
        assert masked.endswith("cdef")
        assert "1234567890" not in masked
        assert mask_secret("short") == "s••••••t"
        assert mask_secret("abc") == "•" * 8

        batch = (
            "OpenAI: sk-openai-123456\n"
            "GitHub - ghp_abcdef123456\n"
            "Anthropic。sk-ant-abcdef123456\n"
            "Cloudflare|cf_abcdef123456\n"
            "Tabbed\tvalue-abcdef123456\n"
            "BareDash-sk-bare-123456\n"
            "BarePeriod.sk-period-123456\n"
            "# 这是注释\n"
            "无法解析的一行\n"
        )
        parsed, parse_errors = parse_import_text(batch)
        names = [item["name"] for item in parsed]
        assert names == [
            "OpenAI",
            "GitHub",
            "Anthropic",
            "Cloudflare",
            "Tabbed",
            "BareDash",
            "BarePeriod",
        ], names
        assert parsed[0]["secret"] == "sk-openai-123456"
        assert parsed[1]["secret"] == "ghp_abcdef123456"
        assert parsed[6]["secret"] == "sk-period-123456"
        assert len(parse_errors) == 1
        assert parse_errors[0]["line"] == 9
        assert "sk-openai" not in parsed[0]["preview"]

    print("自检通过：加密、解密、修改密码、篡改检测、自动备份、批量导入解析均正常。")


if __name__ == "__main__":
    run_selftest()
