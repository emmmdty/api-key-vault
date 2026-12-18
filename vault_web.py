#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""API Key Vault 桌面入口：pywebview 界面 + 本地加密后端。"""

from __future__ import annotations

import argparse
import ctypes
import hashlib
import json
import os
import re
import shutil
import ssl
import sys
import threading
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import webview

import vault_core as core

CF_UNICODETEXT = 13
GMEM_MOVEABLE = 0x0002
ERROR_ALREADY_EXISTS = 183


# ---------------------------------------------------------------------------
# Windows 剪贴板（自动清除密钥，不额外依赖）
# ---------------------------------------------------------------------------

if sys.platform == "win32":
    _user32 = ctypes.WinDLL("user32", use_last_error=True)
    _kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)

    _user32.OpenClipboard.argtypes = [ctypes.c_void_p]
    _user32.OpenClipboard.restype = ctypes.c_bool
    _user32.CloseClipboard.restype = ctypes.c_bool
    _user32.EmptyClipboard.restype = ctypes.c_bool
    _user32.GetClipboardData.argtypes = [ctypes.c_uint]
    _user32.GetClipboardData.restype = ctypes.c_void_p
    _user32.SetClipboardData.argtypes = [ctypes.c_uint, ctypes.c_void_p]
    _user32.SetClipboardData.restype = ctypes.c_void_p
    _kernel32.GlobalAlloc.argtypes = [ctypes.c_uint, ctypes.c_size_t]
    _kernel32.GlobalAlloc.restype = ctypes.c_void_p
    _kernel32.GlobalLock.argtypes = [ctypes.c_void_p]
    _kernel32.GlobalLock.restype = ctypes.c_void_p
    _kernel32.GlobalUnlock.argtypes = [ctypes.c_void_p]
    _kernel32.GlobalUnlock.restype = ctypes.c_bool
    _kernel32.GlobalFree.argtypes = [ctypes.c_void_p]
    _kernel32.GlobalFree.restype = ctypes.c_void_p


def _open_clipboard() -> bool:
    if sys.platform != "win32":
        return False
    for _ in range(12):
        if _user32.OpenClipboard(None):
            return True
        time.sleep(0.025)
    return False


def _set_clipboard_text(text: str) -> bool:
    if sys.platform != "win32":
        return False
    encoded = text.encode("utf-16-le") + b"\x00\x00"
    handle = _kernel32.GlobalAlloc(GMEM_MOVEABLE, len(encoded))
    if not handle:
        return False
    transferred = False
    try:
        pointer = _kernel32.GlobalLock(handle)
        if not pointer:
            return False
        try:
            ctypes.memmove(pointer, encoded, len(encoded))
        finally:
            _kernel32.GlobalUnlock(handle)
        if not _open_clipboard():
            return False
        try:
            _user32.EmptyClipboard()
            if not _user32.SetClipboardData(CF_UNICODETEXT, handle):
                return False
            transferred = True
            return True
        finally:
            _user32.CloseClipboard()
    finally:
        if not transferred:
            _kernel32.GlobalFree(handle)


def _get_clipboard_text() -> str | None:
    if sys.platform != "win32":
        return None
    if not _open_clipboard():
        return None
    try:
        handle = _user32.GetClipboardData(CF_UNICODETEXT)
        if not handle:
            return ""
        pointer = _kernel32.GlobalLock(handle)
        if not pointer:
            return ""
        try:
            return ctypes.wstring_at(pointer)
        finally:
            _kernel32.GlobalUnlock(handle)
    finally:
        _user32.CloseClipboard()


def _empty_clipboard() -> None:
    if sys.platform != "win32":
        return
    if _open_clipboard():
        try:
            _user32.EmptyClipboard()
        finally:
            _user32.CloseClipboard()


class ClipboardManager:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._text: str | None = None
        self._timer: threading.Timer | None = None

    def copy(self, text: str, auto_clear: bool = True) -> None:
        if not _set_clipboard_text(text):
            raise RuntimeError("无法写入 Windows 剪贴板，可能被其它程序占用，请重试。")
        with self._lock:
            if self._timer is not None:
                self._timer.cancel()
                self._timer = None
            self._text = text if auto_clear else None
            if auto_clear:
                timer = threading.Timer(
                    core.CLIPBOARD_CLEAR_SECONDS, self._expire, args=(text,)
                )
                timer.daemon = True
                timer.start()
                self._timer = timer

    def _expire(self, text: str) -> None:
        with self._lock:
            self._timer = None
            if self._text != text:
                return
            self._text = None
        try:
            if _get_clipboard_text() == text:
                _empty_clipboard()
        except Exception:
            pass

    def clear_if_ours(self) -> None:
        with self._lock:
            text = self._text
            self._text = None
            if self._timer is not None:
                self._timer.cancel()
                self._timer = None
        if text is not None:
            try:
                if _get_clipboard_text() == text:
                    _empty_clipboard()
            except Exception:
                pass


# ---------------------------------------------------------------------------
# 工具
# ---------------------------------------------------------------------------

def resource_root() -> Path:
    if getattr(sys, "frozen", False):
        return Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return Path(__file__).resolve().parent


def app_icon_path() -> Path:
    return resource_root() / "assets" / "app.ico"


def error_log_path() -> Path:
    return core.app_data_dir() / "vault_error.log"


def log_exception(message: str | None = None) -> None:
    path = error_log_path()
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="utf-8") as handle:
            if message:
                handle.write(message.rstrip() + "\n")
            handle.write(traceback.format_exc())
            handle.write("\n")
    except OSError:
        pass


def show_error(message: str) -> None:
    try:
        ctypes.windll.user32.MessageBoxW(None, message, core.APP_TITLE, 0x10)
    except Exception:
        print(message, file=sys.stderr)


def clean_text(value: Any, limit: int) -> str:
    if value is None:
        return ""
    if not isinstance(value, str):
        value = str(value)
    return value[:limit]


def clean_tags(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    tags: list[str] = []
    for item in value:
        tag = clean_text(item, 40).strip()
        if tag and tag not in tags:
            tags.append(tag)
        if len(tags) >= 30:
            break
    return tags


def entry_meta(entry: core.Entry) -> dict[str, Any]:
    return {
        "id": entry.id,
        "name": entry.name,
        "alias": entry.alias,
        "provider_id": entry.provider_id,
        "plan_id": entry.plan_id,
        "service": entry.service,
        "username": entry.username,
        "url": entry.url,
        "base_url": entry.base_url,
        "base_url_anthropic": entry.base_url_anthropic,
        "notes": entry.notes,
        "tags": list(entry.tags),
        "created_at": entry.created_at,
        "updated_at": entry.updated_at,
        "has_secret": bool(entry.secret),
        "secret_preview": core.mask_secret(entry.secret),
    }


def sorted_meta(entries: list[core.Entry]) -> list[dict[str, Any]]:
    return [entry_meta(entry) for entry in entries]


_LEGACY_TEMPLATE_TAGS = ("AI", "LLM")
_LEGACY_TEMPLATE_HINTS = ("国内", "国外", "订阅", "按量")


def _from_builtin_template(entry: core.Entry) -> bool:
    provider = (entry.provider_id or "").strip()
    plan = (entry.plan_id or "").strip()
    return bool(provider and plan and provider != "custom" and not provider.startswith("custom-"))


def clean_legacy_auto_tags(entries: list[core.Entry]) -> bool:
    """只清理旧模板自动写入的 AI / LLM 标签，保留国内/国外、订阅/按量 和用户自建标签。"""
    changed = False
    for entry in entries:
        tags = list(entry.tags)
        if "AI" not in tags or "LLM" not in tags:
            continue
        template_like = _from_builtin_template(entry) or any(
            hint in tags for hint in _LEGACY_TEMPLATE_HINTS
        )
        if not template_like:
            # 没有模板来源、也没有任何旧默认标签特征：两个标签都当作用户自建，保留。
            continue
        cleaned = [tag for tag in tags if tag not in _LEGACY_TEMPLATE_TAGS]
        if cleaned != tags:
            entry.tags = cleaned
            changed = True
    return changed


# ---------------------------------------------------------------------------
# 连接测试（只读请求；不落盘、不打印密钥）
# ---------------------------------------------------------------------------

_TEST_TIMEOUT = 6
_TEST_MAX_BYTES = 2_000_000
_TEST_UA = f"ApiKeyVault/{core.APP_VERSION}"


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[override]
        # 测试请求不跟随跳转，避免把 Key 带到非预期域名。
        return None


def _redact(value: Any, secret: str = "") -> str:
    text = str(value or "")
    if secret:
        text = text.replace(secret, "***")
    text = re.sub(r"(?i)(bearer\s+)[A-Za-z0-9._\-]+", r"\1***", text)
    text = re.sub(r"(?i)(sk-[A-Za-z0-9_\-]{3})[A-Za-z0-9_\-]+", r"\1***", text)
    return text.strip()[:300]


def _http_request(
    method: str, url: str, headers: dict[str, str], secret: str = ""
) -> dict[str, Any]:
    request_headers = {
        "Accept": "application/json",
        "User-Agent": _TEST_UA,
        "Cache-Control": "no-store",
    }
    request_headers.update(headers)
    data = b"" if method.upper() == "POST" else None
    request = urllib.request.Request(
        url, data=data, headers=request_headers, method=method.upper()
    )
    opener = urllib.request.build_opener(
        _NoRedirect(), urllib.request.HTTPSHandler(context=ssl.create_default_context())
    )
    started = time.perf_counter()
    status = 0
    raw = b""
    error = ""
    try:
        with opener.open(request, timeout=_TEST_TIMEOUT) as response:
            status = int(getattr(response, "status", 0) or 0)
            raw = response.read(_TEST_MAX_BYTES)
    except urllib.error.HTTPError as exc:
        status = int(exc.code or 0)
        try:
            raw = exc.read(_TEST_MAX_BYTES)
        except Exception:
            raw = b""
    except (urllib.error.URLError, TimeoutError, OSError, ssl.SSLError) as exc:
        error = _redact(getattr(exc, "reason", exc), secret)
    latency = int((time.perf_counter() - started) * 1000)
    text = raw.decode("utf-8", "replace")
    payload: Any = None
    if text:
        try:
            payload = json.loads(text)
        except json.JSONDecodeError:
            payload = None
    return {
        "http_status": status,
        "payload": payload,
        "text": text,
        "latency": latency,
        "error": error,
    }


def _auth_headers(secret: str, style: str = "bearer") -> dict[str, str]:
    if style == "anthropic":
        return {"x-api-key": secret, "anthropic-version": "2023-06-01"}
    if style == "google":
        return {"x-goog-api-key": secret}
    if style == "azure":
        return {"api-key": secret}
    if style == "zhipu":
        # 智谱 monitor 接口使用裸 Key，不带 Bearer 前缀。
        return {"Authorization": secret}
    return {"Authorization": f"Bearer {secret}"}


def _check(label: str, status: str, detail: str = "") -> dict[str, str]:
    return {"label": label, "status": status, "detail": detail}


def _result(
    status: str,
    message: str,
    latency: int = 0,
    checks: list[dict[str, str]] | None = None,
    quota: list[dict[str, str]] | None = None,
    http_status: int = 0,
) -> dict[str, Any]:
    return {
        "ok": True,
        "status": status,
        "message": message,
        "latency_ms": latency,
        "checks": checks or [],
        "quota": quota or [],
        "http_status": http_status,
    }


def _response_message(payload: Any, text: str, secret: str = "") -> str:
    message = ""
    if isinstance(payload, dict):
        error = payload.get("error")
        if isinstance(error, dict):
            message = str(error.get("message") or error.get("code") or "")
        elif isinstance(error, str):
            message = error
        if not message:
            message = str(
                payload.get("message")
                or payload.get("msg")
                or payload.get("detail")
                or ""
            )
        base_resp = payload.get("base_resp")
        if not message and isinstance(base_resp, dict):
            message = str(base_resp.get("status_msg") or "")
    if not message:
        message = text
    return _redact(message, secret)


def _generic_outcome(data: dict[str, Any], secret: str) -> tuple[str, str]:
    if data.get("error"):
        return "unknown", f"网络请求失败：{data['error']}"
    status = int(data.get("http_status") or 0)
    message = _response_message(data.get("payload"), data.get("text", ""), secret)
    if status in (401, 403):
        return "invalid", "密钥无效、已撤销或没有权限" + (f"：{message}" if message else "")
    if status == 402:
        return "warning", "密钥有效，但账户余额或额度不足" + (f"：{message}" if message else "")
    if status == 429:
        return "warning", "密钥有效，但触发了限流，可能额度不足" + (f"：{message}" if message else "")
    if status == 404:
        return "unknown", "该服务商没有可用的测试接口（404）"
    if status == 405:
        return "unknown", "该服务商不支持这种测试方式（405）"
    if 500 <= status < 600:
        return "unknown", f"服务商接口暂时不可用（HTTP {status}）"
    if status == 200:
        return "valid", "密钥有效"
    return "unknown", f"返回 HTTP {status}" + (f"：{message}" if message else "")


def _model_count(payload: Any) -> int:
    if isinstance(payload, list):
        return len(payload)
    if isinstance(payload, dict):
        for key in ("data", "models", "items"):
            value = payload.get(key)
            if isinstance(value, list):
                return len(value)
    return 0


def _test_models(
    secret: str, url: str, style: str = "bearer", label: str = "API Key"
) -> dict[str, Any]:
    data = _http_request("GET", url, _auth_headers(secret, style), secret)
    if data["http_status"] == 200:
        count = _model_count(data["payload"])
        detail = f"服务端已接受该密钥" + (f"，可访问 {count} 个模型" if count else "")
        return _result(
            "valid",
            "密钥有效" + (f"，可访问 {count} 个模型" if count else ""),
            data["latency"],
            [_check(label, "valid", detail)],
            http_status=200,
        )
    status, message = _generic_outcome(data, secret)
    return _result(
        status,
        message,
        data["latency"],
        [_check(label, status, message)],
        http_status=int(data.get("http_status") or 0),
    )


def _as_float(value: Any) -> float | None:
    if value is None or value == "":
        return None
    try:
        if isinstance(value, str):
            value = value.replace("%", "").replace(",", "").strip()
        return float(value)
    except (TypeError, ValueError):
        return None


def _money(value: Any, currency: str = "") -> str:
    if value is None or value == "":
        return "—"
    text = str(value)
    return f"{text} {currency}".strip()


_MIN_REASONABLE_YEAR = 2000
_MAX_REASONABLE_YEAR = 2100


def _iso_from_iso(value: Any) -> str:
    """规范化服务商返回的 ISO 8601 时间；无效或明显超出合理年份时返回空串。"""
    text = str(value or "").strip()
    if not text:
        return ""
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return ""
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    parsed = parsed.astimezone(timezone.utc)
    if not _MIN_REASONABLE_YEAR <= parsed.year <= _MAX_REASONABLE_YEAR:
        return ""
    return parsed.isoformat(timespec="seconds").replace("+00:00", "Z")


def _iso_from_epoch_ms(ms: float) -> str:
    try:
        parsed = datetime.fromtimestamp(ms / 1000.0, tz=timezone.utc)
    except (OverflowError, OSError, ValueError):
        return ""
    if not _MIN_REASONABLE_YEAR <= parsed.year <= _MAX_REASONABLE_YEAR:
        return ""
    return parsed.isoformat(timespec="seconds").replace("+00:00", "Z")


def _iso_from_ms(value: Any) -> str:
    """把 Unix 时间戳转成 UTC ISO 8601；兼容 10 位秒级与 13 位毫秒级，筛掉异常值。"""
    ms = _as_float(value)
    if ms is None or ms <= 0:
        return ""
    if ms < 100_000_000_000:  # 10 位秒级时间戳
        ms *= 1000.0
    return _iso_from_epoch_ms(ms)


def _iso_after_ms(value: Any) -> str:
    """把“还剩多少毫秒”换算成绝对 UTC 时间；用于只给倒计时的接口。"""
    ms = _as_float(value)
    if ms is None or ms <= 0:
        return ""
    now_ms = datetime.now(timezone.utc).timestamp() * 1000.0
    return _iso_from_epoch_ms(now_ms + ms)


def _quota_row(
    label: str, value: str, status: str = "valid", resets_at: str = ""
) -> dict[str, str]:
    row = {"label": label, "value": value, "status": status}
    if resets_at:
        row["resets_at"] = resets_at
    return row


def _test_deepseek(secret: str, entry: core.Entry) -> dict[str, Any]:
    data = _http_request(
        "GET", "https://api.deepseek.com/user/balance", _auth_headers(secret), secret
    )
    if data["http_status"] != 200:
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))
    payload = data["payload"] if isinstance(data["payload"], dict) else {}
    infos = payload.get("balance_infos") or []
    quota: list[dict[str, str]] = []
    for info in infos if isinstance(infos, list) else []:
        if not isinstance(info, dict):
            continue
        currency = str(info.get("currency") or "")
        quota.append(
            {
                "label": f"余额（{currency or '币种未知'}）",
                "value": _money(info.get("total_balance"), currency),
                "status": "valid",
            }
        )
        quota.append(
            {
                "label": f"其中赠送 / 充值（{currency or '—'}）",
                "value": f"{_money(info.get('granted_balance'), currency)} / {_money(info.get('topped_up_balance'), currency)}",
                "status": "valid",
            }
        )
    available = payload.get("is_available")
    status = "valid" if available is not False else "warning"
    message = "余额充足，Key 有效" if available is not False else "Key 有效，但账户余额不足"
    return _result(
        status,
        message,
        data["latency"],
        [_check("API Key", "valid", "余额接口已接受该密钥")],
        quota,
        http_status=200,
    )


def _kimi_region(entry: core.Entry) -> str:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    return "global" if ("moonshot.ai" in base or "kimi.ai" in base) else "cn"


def _test_kimi_api(secret: str, entry: core.Entry) -> dict[str, Any]:
    global_site = _kimi_region(entry) == "global"
    host = "https://api.moonshot.ai" if global_site else "https://api.moonshot.cn"
    currency = "USD" if global_site else "CNY"
    data = _http_request("GET", f"{host}/v1/users/me/balance", _auth_headers(secret), secret)
    if data["http_status"] != 200:
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))
    payload = data["payload"] if isinstance(data["payload"], dict) else {}
    if payload.get("status") is False or payload.get("code") not in (0, None, "0"):
        message = _response_message(payload, data["text"], secret) or "余额接口返回失败"
        return _result("warning", message, data["latency"], [_check("API Key", "valid", "服务端已接受该密钥")], http_status=200)
    body = payload.get("data") if isinstance(payload.get("data"), dict) else {}
    available = _as_float(body.get("available_balance"))
    quota = [
        {"label": "可用余额", "value": _money(body.get("available_balance"), currency), "status": "valid" if (available is None or available > 0) else "warning"},
        {"label": "现金 / 代金券", "value": f"{_money(body.get('cash_balance'), currency)} / {_money(body.get('voucher_balance'), currency)}", "status": "valid"},
    ]
    status = "valid" if (available is None or available > 0) else "warning"
    message = "余额充足，Key 有效" if status == "valid" else "Key 有效，但可用余额不足"
    return _result(status, message, data["latency"], [_check("API Key", "valid", "余额接口已接受该密钥")], quota, http_status=200)


def _test_kimi_code(secret: str, entry: core.Entry) -> dict[str, Any]:
    global_site = _kimi_region(entry) == "global"
    base = "https://api.kimi.ai/coding/v1" if global_site else "https://api.kimi.com/coding/v1"
    data = _http_request("GET", f"{base}/usages", _auth_headers(secret), secret)
    if data["http_status"] != 200:
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))
    payload = data["payload"] if isinstance(data["payload"], dict) else {}
    quota: list[dict[str, str]] = []
    seen: set[str] = set()
    worst = False

    def add_window(label: str, limit: Any, remaining: Any, used: Any, reset: Any) -> None:
        nonlocal worst
        limit_value = _as_float(limit)
        remaining_value = _as_float(remaining)
        used_value = _as_float(used)
        if remaining_value is None and limit_value is not None and used_value is not None:
            # 新响应只给 limit + used，没有 remaining。
            remaining_value = max(0.0, limit_value - used_value)
        reset_at = _iso_from_iso(reset)
        if limit_value and remaining_value is not None:
            pct = max(0.0, min(100.0, remaining_value / limit_value * 100.0))
            quota.append(
                _quota_row(
                    label,
                    f"剩余 {pct:.0f}%（{remaining_value:g}/{limit_value:g}）",
                    "valid" if pct > 0 else "warning",
                    reset_at,
                )
            )
            seen.add(label)
            worst = worst or pct <= 0
        elif remaining_value is not None:
            quota.append(
                _quota_row(
                    label,
                    f"剩余 {remaining_value:g}",
                    "valid" if remaining_value > 0 else "warning",
                    reset_at,
                )
            )
            seen.add(label)
            worst = worst or remaining_value <= 0

    for index, item in enumerate(payload.get("limits") or []):
        if not isinstance(item, dict):
            continue
        detail = item.get("detail") if isinstance(item.get("detail"), dict) else item
        add_window(
            "5 小时窗口" if index == 0 else f"窗口 {index + 1}",
            detail.get("limit"),
            detail.get("remaining"),
            detail.get("used"),
            detail.get("resetTime") or item.get("resetTime"),
        )

    # 旧响应：usage.limit / remaining / resetTime。
    usage = payload.get("usage") if isinstance(payload.get("usage"), dict) else {}
    if usage and "周窗口" not in seen:
        add_window(
            "周窗口",
            usage.get("limit"),
            usage.get("remaining"),
            usage.get("used"),
            usage.get("resetTime"),
        )

    # 新响应：usages.limit_5h / limit_7d / limit_month_total / limit_month_code，
    # 每项是 used_ratio（0–1）+ reset_time（snake_case）。
    usages = payload.get("usages") if isinstance(payload.get("usages"), dict) else {}
    for key, label in (
        ("limit_5h", "5 小时窗口"),
        ("limit_7d", "周窗口"),
        ("limit_month_total", "月额度（总额）"),
        ("limit_month_code", "月额度（Code）"),
    ):
        item = usages.get(key)
        if not isinstance(item, dict) or label in seen:
            continue
        ratio = _as_float(item.get("used_ratio"))
        if ratio is None:
            continue
        used = ratio * 100.0 if ratio <= 1.0 else ratio
        used = max(0.0, min(100.0, used))
        remaining = 100.0 - used
        quota.append(
            _quota_row(
                label,
                f"剩余 {remaining:.0f}%（已用 {used:.0f}%）",
                "valid" if remaining > 0 else "warning",
                _iso_from_iso(item.get("reset_time")),
            )
        )
        seen.add(label)
        worst = worst or remaining <= 0

    status = "warning" if quota and worst else "valid"
    message = "Kimi Code 额度查询成功" + ("，额度可能已用尽" if status == "warning" else "")
    return _result(status, message, data["latency"], [_check("API Key", "valid", "用量接口已接受该密钥")], quota, http_status=200)


def _test_minimax(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    global_site = "minimax.io" in base
    is_plan = entry.plan_id.startswith("m-plan") or "/anthropic" in base
    if is_plan:
        url = "https://www.minimax.io/v1/token_plan/remains" if global_site else "https://www.minimax.cn/v1/token_plan/remains"
        data = _http_request("GET", url, _auth_headers(secret), secret)
        if data["http_status"] != 200:
            status, message = _generic_outcome(data, secret)
            return _result(status, message, data["latency"], [_check("订阅 Key", status, message)], http_status=int(data["http_status"]))
        payload = data["payload"] if isinstance(data["payload"], dict) else {}
        base_resp = payload.get("base_resp") if isinstance(payload.get("base_resp"), dict) else {}
        code = base_resp.get("status_code")
        if code in (1004, 2049):
            message = _redact(base_resp.get("status_msg") or "订阅 Key 无效或与站点不匹配", secret)
            return _result("invalid", message, data["latency"], [_check("订阅 Key", "invalid", message)], http_status=200)
        if code not in (0, None, "0"):
            message = _redact(base_resp.get("status_msg") or f"额度接口错误 {code}", secret)
            return _result("unknown", message, data["latency"], [_check("订阅 Key", "unknown", message)], http_status=200)
        quota: list[dict[str, str]] = []
        worst = False
        for row in payload.get("model_remains") or []:
            if not isinstance(row, dict):
                continue
            name = str(row.get("model_name") or row.get("model") or "general")
            interval = _as_float(row.get("current_interval_remaining_percent"))
            weekly = _as_float(row.get("current_weekly_remaining_percent"))
            interval_reset = _iso_from_ms(row.get("end_time")) or _iso_after_ms(row.get("remains_time"))
            weekly_reset = _iso_from_ms(row.get("weekly_end_time")) or _iso_after_ms(row.get("weekly_remains_time"))
            if interval is not None:
                quota.append(
                    _quota_row(
                        f"{name} · 5 小时窗口",
                        f"剩余 {interval:g}%",
                        "valid" if interval > 0 else "warning",
                        interval_reset,
                    )
                )
                worst = worst or interval <= 0
            if weekly is not None:
                quota.append(
                    _quota_row(
                        f"{name} · 周窗口",
                        f"剩余 {weekly:g}%",
                        "valid" if weekly > 0 else "warning",
                        weekly_reset,
                    )
                )
                worst = worst or weekly <= 0
        status = "warning" if quota and worst else "valid"
        message = "M Plan 额度查询成功" + ("，额度可能已用尽" if status == "warning" else "")
        return _result(status, message, data["latency"], [_check("订阅 Key", "valid", "额度接口已接受该密钥")], quota, http_status=200)
    url = "https://api.minimax.io/account/query_balance" if global_site else "https://api.minimax.cn/account/query_balance"
    data = _http_request("GET", url, _auth_headers(secret), secret)
    if data["http_status"] != 200:
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))
    payload = data["payload"] if isinstance(data["payload"], dict) else {}
    body = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    quota: list[dict[str, str]] = []
    for key, label in (
        ("available_amount", "可用余额"),
        ("cash_balance", "现金余额"),
        ("voucher_balance", "代金券"),
        ("credit_balance", "积分"),
        ("owed_amount", "欠费"),
    ):
        value = body.get(key)
        if value not in (None, ""):
            quota.append({"label": label, "value": str(value), "status": "valid"})
    status = "valid"
    available = _as_float(body.get("available_amount"))
    if available is not None and available <= 0:
        status = "warning"
    message = "Key 有效，余额查询成功" + ("，但可用余额不足" if status == "warning" else "")
    return _result(status, message, data["latency"], [_check("API Key", "valid", "余额接口已接受该密钥")], quota, http_status=200)


def _test_zhipu_quota(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    global_site = "z.ai" in base
    url = "https://api.z.ai/api/monitor/usage/quota/limit" if global_site else "https://open.bigmodel.cn/api/monitor/usage/quota/limit"
    data = _http_request("GET", url, _auth_headers(secret, "zhipu"), secret)
    if data["http_status"] != 200:
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("Coding Plan", status, message)], http_status=int(data["http_status"]))
    payload = data["payload"] if isinstance(data["payload"], dict) else {}
    if payload.get("success") is False:
        message = _response_message(payload, data["text"], secret) or "套餐额度接口返回失败"
        lowered = message.lower()
        if "coding plan" in lowered and any(word in message for word in ("不存在", "未开通", "没有", "not exist", "no coding", "not subscribed")):
            return _result("unsupported", message, data["latency"], [_check("Coding Plan", "unknown", message)], http_status=200)
        return _result("unknown", message, data["latency"], [_check("Coding Plan", "unknown", message)], http_status=200)
    body = payload.get("data") if isinstance(payload.get("data"), dict) else {}
    quota: list[dict[str, str]] = []
    worst = False
    for item in body.get("limits") or []:
        if not isinstance(item, dict):
            continue
        kind = str(item.get("type") or "")
        if kind.upper() not in ("TOKENS_LIMIT", "CREDIT_LIMIT"):
            continue
        used = _as_float(item.get("percentage"))
        if used is None:
            continue
        remaining = max(0.0, 100.0 - used)
        unit = item.get("unit")
        label = "5 小时窗口" if unit == 3 else "周窗口" if unit == 6 else "额度"
        quota.append(
            _quota_row(
                label,
                f"剩余 {remaining:.0f}%（已用 {used:.0f}%）",
                "valid" if remaining > 0 else "warning",
                _iso_from_ms(item.get("nextResetTime")),
            )
        )
        worst = worst or remaining <= 0
    level = body.get("level")
    status = "warning" if quota and worst else "valid"
    message = "GLM Coding Plan 额度查询成功" + (f"（{level}）" if level else "") + ("，额度可能已用尽" if status == "warning" else "")
    return _result(status, message, data["latency"], [_check("Coding Plan", "valid", "服务端已接受该密钥")], quota, http_status=200)


def _test_zhipu(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    coding = entry.plan_id.startswith("coding") or "/anthropic" in base or "/coding/" in base
    coding_result: dict[str, Any] | None = None
    if coding:
        coding_result = _test_zhipu_quota(secret, entry)
        if coding_result["status"] in ("valid", "warning", "invalid"):
            return coding_result
    global_site = "z.ai" in base
    url = "https://api.z.ai/api/paas/v4/models" if global_site else "https://open.bigmodel.cn/api/paas/v4/models"
    model_result = _test_models(secret, url, "bearer", "API Key")
    if model_result["status"] == "valid":
        return model_result
    if coding_result is not None and coding_result["status"] == "unsupported" and model_result["status"] == "invalid":
        return _result(
            "unknown",
            "套餐额度接口未返回额度，标准 API 端点也拒绝了该 Key；请确认 Key 类型是否匹配。",
            model_result.get("latency_ms", 0),
            [_check("Coding Plan", "unknown", "未返回套餐额度"), _check("标准 API", "invalid", "Key 类型可能不匹配")],
            http_status=model_result.get("http_status", 0),
        )
    return model_result


def _test_stepfun(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    global_site = "stepfun.ai" in base
    host = "https://api.stepfun.ai" if global_site else "https://api.stepfun.com"
    data = _http_request("GET", f"{host}/v1/accounts", _auth_headers(secret), secret)
    if data["http_status"] == 200:
        payload = data["payload"] if isinstance(data["payload"], dict) else {}
        balance = _as_float(payload.get("balance"))
        quota = [
            {"label": "可用余额", "value": _money(payload.get("balance"), "USD" if global_site else "CNY"), "status": "valid" if (balance is None or balance > 0) else "warning"},
            {"label": "账户类型", "value": str(payload.get("type") or "—"), "status": "valid"},
        ]
        status = "valid" if (balance is None or balance > 0) else "warning"
        return _result(status, "账户接口已接受该密钥" + ("，但余额不足" if status == "warning" else ""), data["latency"], [_check("API Key", "valid", "账户接口已接受该密钥")], quota, http_status=200)
    data2 = _test_models(
        secret,
        f"{host}/step_plan/v1/models" if (entry.plan_id.startswith("step-plan") or "/step_plan" in base) else f"{host}/v1/models",
        "bearer",
        "API Key",
    )
    if data2["status"] == "valid":
        return data2
    status, message = _generic_outcome(data, secret)
    return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))


def _test_openrouter(secret: str, entry: core.Entry) -> dict[str, Any]:
    data = _http_request("GET", "https://openrouter.ai/api/v1/key", _auth_headers(secret), secret)
    if data["http_status"] != 200:
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))
    payload = data["payload"] if isinstance(data["payload"], dict) else {}
    body = payload.get("data") if isinstance(payload.get("data"), dict) else {}
    remaining = _as_float(body.get("limit_remaining"))
    limit = _as_float(body.get("limit"))
    usage = _as_float(body.get("usage"))
    budget = body.get("effective_budget") if isinstance(body.get("effective_budget"), dict) else {}
    budgets = body.get("budgets") if isinstance(body.get("budgets"), list) else []
    key_limit_reset = ""
    for item in budgets:
        if not isinstance(item, dict) or str(item.get("scope") or "") != "key_limit":
            continue
        key_limit_reset = _iso_from_iso(item.get("resets_at"))
        if key_limit_reset:
            break
    if not key_limit_reset and str(budget.get("scope") or "") == "key_limit":
        key_limit_reset = _iso_from_iso(budget.get("resets_at"))
    quota: list[dict[str, str]] = []
    if limit is not None:
        quota.append(_quota_row("Key 额度上限", f"${limit:g}"))
    if remaining is not None:
        quota.append(
            _quota_row(
                "Key 剩余额度",
                f"${remaining:g}",
                "valid" if remaining > 0 else "warning",
                key_limit_reset,
            )
        )
    if usage is not None:
        quota.append(_quota_row("Key 累计已用", f"${usage:g}"))
    if budget.get("remaining_usd") is not None:
        quota.append(
            _quota_row(
                "生效预算剩余",
                f"${budget.get('remaining_usd')}",
                "valid",
                _iso_from_iso(budget.get("resets_at")),
            )
        )
    status = "warning" if remaining is not None and remaining <= 0 else "valid"
    message = "Key 有效，额度查询成功" + ("，但 Key 额度已用尽" if status == "warning" else "")
    return _result(status, message, data["latency"], [_check("API Key", "valid", "Key 信息接口已接受该密钥")], quota, http_status=200)


def _test_cohere(secret: str, entry: core.Entry) -> dict[str, Any]:
    data = _http_request("POST", "https://api.cohere.com/v1/check-api-key", _auth_headers(secret), secret)
    if data["http_status"] == 200:
        payload = data["payload"] if isinstance(data["payload"], dict) else {}
        if payload.get("valid") is False:
            return _result("invalid", "Cohere 明确返回该密钥无效", data["latency"], [_check("API Key", "invalid", "valid=false")], http_status=200)
        return _result("valid", "密钥有效", data["latency"], [_check("API Key", "valid", "Cohere 校验接口返回 valid")], http_status=200)
    if data["http_status"] in (404, 405):
        return _test_models(secret, "https://api.cohere.com/v1/models")
    status, message = _generic_outcome(data, secret)
    return _result(status, message, data["latency"], [_check("API Key", status, message)], http_status=int(data["http_status"]))


def _test_siliconflow(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    global_site = "siliconflow.com" in base
    host = "https://api.siliconflow.com" if global_site else "https://api.siliconflow.cn"
    result = _test_models(secret, f"{host}/v1/models")
    if result["status"] != "valid":
        return result
    if global_site:
        data = _http_request("GET", f"{host}/v1/user/info", _auth_headers(secret), secret)
        if data["http_status"] == 200:
            payload = data["payload"] if isinstance(data["payload"], dict) else {}
            body = payload.get("data") if isinstance(payload.get("data"), dict) else payload
            quota = [
                {"label": "总余额", "value": _money(body.get("totalBalance"), "USD"), "status": "valid"},
                {"label": "现金 / 赠送", "value": f"{_money(body.get('chargeBalance'), 'USD')} / {_money(body.get('balance'), 'USD')}", "status": "valid"},
            ]
            result["quota"] = quota
            result["message"] = "密钥有效，余额查询成功"
            result["checks"].append(_check("余额", "valid", "user/info 已返回余额"))
        elif data["http_status"] == 410:
            result["checks"].append(_check("余额", "warning", "SiliconFlow 已下线该余额接口"))
    else:
        result["checks"].append(_check("余额", "unknown", "SiliconFlow 国内站余额接口已下线，仅能验证 Key"))
    return result


def _test_azure(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = (entry.base_url or "").strip().rstrip("/")
    parsed = urllib.parse.urlsplit(base)
    host = (parsed.hostname or "").lower()
    if not host.endswith(".openai.azure.com") or "your-resource" in host:
        return _result("unsupported", "请先把 Azure 资源名填入 API 地址（https://<resource>.openai.azure.com/openai/v1）。")
    return _test_models(secret, f"{base}/models", "azure", "Azure Key")


def _test_opencode(secret: str, entry: core.Entry) -> dict[str, Any]:
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    is_go = entry.plan_id == "go" or "/inference/go" in base
    if is_go:
        data = _http_request(
            "GET", "https://opencode.ai/inference/go/v1/usage", _auth_headers(secret), secret
        )
        if data["http_status"] == 200:
            payload = data["payload"] if isinstance(data["payload"], dict) else {}
            usage = payload.get("usage") if isinstance(payload.get("usage"), dict) else {}
            quota: list[dict[str, str]] = []
            worst = False
            for key, label in (("rolling", "5 小时窗口"), ("weekly", "周窗口"), ("monthly", "月额度")):
                item = usage.get(key)
                if not isinstance(item, dict):
                    continue
                percent = _as_float(item.get("percent"))
                if percent is None:
                    continue
                remaining = max(0.0, 100.0 - percent)
                limited = str(item.get("status") or "").lower() == "rate-limited" or remaining <= 0
                quota.append(
                    _quota_row(
                        label,
                        f"剩余 {remaining:.0f}%（已用 {percent:.0f}%）",
                        "warning" if limited else "valid",
                        _iso_from_iso(item.get("resetsAt")),
                    )
                )
                worst = worst or limited
            status = "warning" if worst else "valid"
            message = "OpenCode Go 额度查询成功" + ("，有窗口已用尽" if status == "warning" else "")
            return _result(status, message, data["latency"], [_check("Go Key", "valid", "用量接口已接受该密钥")], quota, http_status=200)
        if data["http_status"] == 403:
            message = _response_message(data.get("payload"), data.get("text", ""), secret) or "该 Key 没有 Go 订阅权限"
            return _result("warning", f"Key 有效，但 Go 订阅不可用：{message}", data["latency"], [_check("Go 订阅", "warning", message)], http_status=403)
        status, message = _generic_outcome(data, secret)
        return _result(status, message, data["latency"], [_check("Go Key", status, message)], http_status=int(data["http_status"]))
    return _test_models(secret, "https://opencode.ai/inference/v1/models")


def _test_custom(secret: str, entry: core.Entry) -> dict[str, Any]:
    openai_base = (entry.base_url or "").strip()
    anthropic_base = (entry.base_url_anthropic or "").strip()
    if openai_base and not anthropic_base:
        lowered = openai_base.lower()
        if "/anthropic" in lowered or "api.anthropic.com" in lowered:
            anthropic_base = openai_base
            openai_base = ""
    if openai_base:
        parsed = urllib.parse.urlsplit(openai_base)
        if parsed.scheme != "https":
            return _result("unsupported", "自定义 Base URL 必须是 https:// 地址。")
        url = openai_base.rstrip("/")
        if url.endswith("/chat/completions"):
            url = url[: -len("/chat/completions")]
        if not url.endswith("/v1"):
            url += "/v1"
        return _test_models(secret, f"{url}/models")
    if anthropic_base:
        parsed = urllib.parse.urlsplit(anthropic_base)
        if parsed.scheme != "https":
            return _result("unsupported", "自定义 Base URL 必须是 https:// 地址。")
        url = anthropic_base.rstrip("/")
        if not url.endswith("/v1"):
            url += "/v1"
        return _test_models(secret, f"{url}/models", "anthropic", "API Key")
    return _result("unsupported", "自定义服务商还没有填写 Base URL，无法测试。")


def _test_entry(entry: core.Entry) -> dict[str, Any]:
    secret = (entry.secret or "").strip()
    if not secret:
        return _result("unsupported", "这条记录没有保存密钥，无法测试。")
    provider = _infer_provider(entry)
    if not provider:
        if entry.base_url or entry.base_url_anthropic:
            return _test_custom(secret, entry)
        return _result("unsupported", "未识别出服务商。为避免把 Key 发到未知地址，已跳过测试。")
    base = f"{entry.base_url} {entry.base_url_anthropic} {entry.url}".lower()
    if provider == "opencode-go":
        return _test_opencode(secret, entry)
    if provider == "deepseek":
        return _test_deepseek(secret, entry)
    if provider == "minimax":
        return _test_minimax(secret, entry)
    if provider == "kimi":
        if "api.kimi." in base or "kimi.com/code" in base or "kimi.ai/code" in base:
            return _test_kimi_code(secret, entry)
        return _test_kimi_api(secret, entry)
    if provider == "glm":
        return _test_zhipu(secret, entry)
    if provider == "stepfun":
        return _test_stepfun(secret, entry)
    if provider == "openrouter":
        return _test_openrouter(secret, entry)
    if provider == "cohere":
        return _test_cohere(secret, entry)
    if provider == "siliconflow":
        return _test_siliconflow(secret, entry)
    if provider == "azure-openai":
        return _test_azure(secret, entry)
    if provider == "perplexity":
        return _result("unsupported", "Perplexity 没有免费的鉴权查询接口；需要发一次最小请求才能验证，暂不自动测试。")
    if provider == "openai":
        return _test_models(secret, "https://api.openai.com/v1/models")
    if provider == "anthropic":
        return _test_models(secret, "https://api.anthropic.com/v1/models", "anthropic", "Claude Key")
    if provider == "gemini":
        return _test_models(secret, "https://generativelanguage.googleapis.com/v1beta/models", "google", "Gemini Key")
    if provider == "xai":
        return _test_models(secret, "https://api.x.ai/v1/models")
    if provider == "mistral":
        return _test_models(secret, "https://api.mistral.ai/v1/models")
    if provider == "groq":
        return _test_models(secret, "https://api.groq.com/openai/v1/models")
    if provider == "together":
        return _test_models(secret, "https://api.together.xyz/v1/models")
    if provider == "qwen":
        if "coding-intl" in base:
            url = "https://coding-intl.dashscope.aliyuncs.com/v1/models"
        elif "coding" in base:
            url = "https://coding.dashscope.aliyuncs.com/v1/models"
        elif "dashscope-intl" in base:
            url = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/models"
        else:
            url = "https://dashscope.aliyuncs.com/compatible-mode/v1/models"
        return _test_models(secret, url)
    if provider == "qianfan":
        if "tokenplan" in base:
            url = "https://qianfan.baidubce.com/v2/tokenplan/personal/models"
        elif "/coding" in base:
            url = "https://qianfan.baidubce.com/v2/coding/models"
        else:
            url = "https://qianfan.baidubce.com/v2/models"
        return _test_models(secret, url)
    if provider == "volcengine":
        if "bytepluses" in base:
            url = "https://ark.ap-southeast.bytepluses.com/api/v3/models"
        elif "/coding" in base:
            url = "https://ark.cn-beijing.volces.com/api/coding/v3/models"
        else:
            url = "https://ark.cn-beijing.volces.com/api/v3/models"
        return _test_models(secret, url)
    if provider == "tencent":
        if "tokenhub.tencentmaas.com" in base:
            url = "https://tokenhub.tencentmaas.com/plan/v3/models"
        elif "lkeap" in base:
            url = "https://api.lkeap.cloud.tencent.com/coding/v3/models"
        else:
            url = "https://api.hunyuan.cloud.tencent.com/v1/models"
        return _test_models(secret, url)
    if provider == "xfyun":
        if "maas-coding-api" in base:
            url = "https://maas-coding-api.cn-huabei-1.xf-yun.com/v2/models"
        else:
            url = "https://spark-api-open.xf-yun.com/v1/models"
        return _test_models(secret, url)
    if provider == "sensenova":
        if "token.sensenova.cn" in base:
            url = "https://token.sensenova.cn/v1/models"
        else:
            url = "https://api.sensenova.cn/compatible-mode/v1/models"
        return _test_models(secret, url)
    if provider == "baichuan":
        return _test_models(secret, "https://api.baichuan-ai.com/v1/models")
    if entry.base_url or entry.base_url_anthropic:
        return _test_custom(secret, entry)
    return _result("unsupported", "该服务商暂不支持连接测试。")


_HOST_PROVIDER = {
    "api.openai.com": "openai",
    "api.anthropic.com": "anthropic",
    "generativelanguage.googleapis.com": "gemini",
    "api.x.ai": "xai",
    "api.mistral.ai": "mistral",
    "api.cohere.com": "cohere",
    "api.groq.com": "groq",
    "openrouter.ai": "openrouter",
    "api.together.xyz": "together",
    "api.perplexity.ai": "perplexity",
    "api.deepseek.com": "deepseek",
    "api.moonshot.cn": "kimi",
    "api.moonshot.ai": "kimi",
    "api.kimi.com": "kimi",
    "api.kimi.ai": "kimi",
    "api.minimax.cn": "minimax",
    "api.minimax.io": "minimax",
    "api.minimaxi.com": "minimax",
    "platform.minimax.cn": "minimax",
    "platform.minimax.io": "minimax",
    "open.bigmodel.cn": "glm",
    "api.z.ai": "glm",
    "dashscope.aliyuncs.com": "qwen",
    "dashscope-intl.aliyuncs.com": "qwen",
    "coding.dashscope.aliyuncs.com": "qwen",
    "coding-intl.dashscope.aliyuncs.com": "qwen",
    "qianfan.baidubce.com": "qianfan",
    "ark.cn-beijing.volces.com": "volcengine",
    "ark.ap-southeast.bytepluses.com": "volcengine",
    "tokenhub.tencentmaas.com": "tencent",
    "api.lkeap.cloud.tencent.com": "tencent",
    "api.hunyuan.cloud.tencent.com": "tencent",
    "maas-coding-api.cn-huabei-1.xf-yun.com": "xfyun",
    "spark-api-open.xf-yun.com": "xfyun",
    "api.stepfun.com": "stepfun",
    "api.stepfun.ai": "stepfun",
    "api.siliconflow.cn": "siliconflow",
    "api.siliconflow.com": "siliconflow",
    "token.sensenova.cn": "sensenova",
    "api.sensenova.cn": "sensenova",
    "api.baichuan-ai.com": "baichuan",
    "opencode.ai": "opencode-go",
}


def _infer_provider(entry: core.Entry) -> str:
    if entry.provider_id:
        return entry.provider_id
    urls = [entry.base_url, entry.url]
    for url in urls:
        host = (urllib.parse.urlsplit(url or "").hostname or "").lower()
        if not host:
            continue
        if host.endswith(".openai.azure.com"):
            return "azure-openai"
        provider = _HOST_PROVIDER.get(host)
        if provider:
            return provider
    text = f"{entry.name} {entry.service}".lower()
    for key, provider in (
        ("openai", "openai"),
        ("anthropic", "anthropic"),
        ("claude", "anthropic"),
        ("gemini", "gemini"),
        ("google", "gemini"),
        ("deepseek", "deepseek"),
        ("moonshot", "kimi"),
        ("kimi", "kimi"),
        ("minimax", "minimax"),
        ("glm", "glm"),
        ("智谱", "glm"),
        ("qwen", "qwen"),
        ("通义", "qwen"),
        ("千帆", "qianfan"),
        ("文心", "qianfan"),
        ("火山", "volcengine"),
        ("豆包", "volcengine"),
        ("腾讯", "tencent"),
        ("混元", "tencent"),
        ("讯飞", "xfyun"),
        ("星火", "xfyun"),
        ("阶跃", "stepfun"),
        ("stepfun", "stepfun"),
        ("硅基", "siliconflow"),
        ("商汤", "sensenova"),
        ("百川", "baichuan"),
    ):
        if key in text:
            return provider
    return ""


# ---------------------------------------------------------------------------
# 暴露给 JavaScript 的 API
# ---------------------------------------------------------------------------

class Api:
    def __init__(self, vault_path: Path) -> None:
        self.vault_path = Path(vault_path)
        self.vault: core.Vault | None = None
        self.window: webview.Window | None = None
        self.clipboard = ClipboardManager()
        self._lock = threading.RLock()
        self._last_activity = time.monotonic()
        self._stop = threading.Event()
        self._lock_reason = ""
        self._idle_thread: threading.Thread | None = None

    # ----- 生命周期 -------------------------------------------------------

    def attach(self, window: webview.Window) -> None:
        self.window = window
        window.events.closing += self._on_closing
        window.events.closed += self._on_closed
        self._idle_thread = threading.Thread(
            target=self._idle_loop, name="vault-idle-watch", daemon=True
        )
        self._idle_thread.start()

    def _on_closing(self, *_args: Any) -> None:
        self._stop.set()
        self.clipboard.clear_if_ours()
        with self._lock:
            self.vault = None

    def _on_closed(self, *_args: Any) -> None:
        self._on_closing()

    def _touch(self) -> None:
        self._last_activity = time.monotonic()

    def _idle_loop(self) -> None:
        while not self._stop.wait(2):
            with self._lock:
                unlocked = self.vault is not None
                idle_for = time.monotonic() - self._last_activity
            if not unlocked or idle_for < core.IDLE_LOCK_SECONDS:
                continue
            with self._lock:
                if self.vault is None:
                    continue
                self.vault = None
                self._lock_reason = "由于长时间未操作，保险库已自动锁定。"
            self.clipboard.clear_if_ours()
            if self.window is not None:
                try:
                    self.window.evaluate_js(
                        "window.onAutoLock && window.onAutoLock();"
                    )
                except Exception:
                    pass

    def _error(self, message: str) -> dict[str, Any]:
        return {"ok": False, "error": message}

    def _require_unlocked(self) -> core.Vault | None:
        return self.vault

    def _find_entry(self, entry_id: Any) -> core.Entry | None:
        if not isinstance(entry_id, str) or self.vault is None:
            return None
        return next(
            (entry for entry in self.vault.entries if entry.id == entry_id), None
        )

    # ----- 启动 / 会话 ----------------------------------------------------

    def bootstrap(self) -> dict[str, Any]:
        self._touch()
        exists = self.vault_path.exists()
        try:
            backup_exists = self.vault_path.with_name(
                self.vault_path.name + ".bak"
            ).exists()
        except OSError:
            backup_exists = False
        return {
            "ok": True,
            "vault_exists": exists,
            "backup_exists": backup_exists,
            "hint": core.read_hint(self.vault_path) if exists else "",
            "data_path": str(self.vault_path),
            "version": core.APP_VERSION,
            "clipboard_seconds": core.CLIPBOARD_CLEAR_SECONDS,
            "idle_seconds": core.IDLE_LOCK_SECONDS,
            "unlocked": self.vault is not None,
        }

    def session_state(self) -> dict[str, Any]:
        # 注意：这个轮询接口不更新 last_activity，否则自动锁定永远不会触发。
        return {
            "ok": True,
            "unlocked": self.vault is not None,
            "reason": self._lock_reason,
        }

    def create_vault(self, password: Any, hint: Any = "") -> dict[str, Any]:
        self._touch()
        password = password if isinstance(password, str) else ""
        try:
            with self._lock:
                if self.vault_path.exists():
                    return self._error("已经存在保险库文件，请先解锁原保险库。")
                vault = core.Vault.create(self.vault_path, password, clean_text(hint, 200))
                self.vault = vault
                self._lock_reason = ""
                self._last_activity = time.monotonic()
                return {
                    "ok": True,
                    "entries": [],
                    "hint": vault.hint,
                    "data_path": str(self.vault_path),
                    "ui": dict(vault.ui),
                }
        except ValueError as exc:
            return self._error(str(exc))
        except OSError as exc:
            return self._error(f"创建保险库失败：{exc}")
        except Exception:
            log_exception()
            return self._error("创建保险库失败，请稍后重试。")

    def unlock(self, password: Any) -> dict[str, Any]:
        self._touch()
        password = password if isinstance(password, str) else ""
        if not password:
            return self._error("请输入主密码。")
        try:
            vault = core.Vault.open(self.vault_path, password)
        except core.WrongPassword:
            return self._error("主密码错误，请重试。")
        except core.VaultNotFound:
            return self._error("找不到保险库文件，可能已经被删除。")
        except core.VaultError as exc:
            return self._error(str(exc))
        except OSError as exc:
            return self._error(f"无法读取保险库：{exc}")
        except Exception:
            log_exception()
            return self._error("打开保险库时发生错误。")

        with self._lock:
            self.vault = vault
            self._lock_reason = ""
            self._last_activity = time.monotonic()
            if clean_legacy_auto_tags(vault.entries):
                try:
                    vault.save()
                except (OSError, ValueError):
                    pass
        return {
            "ok": True,
            "entries": sorted_meta(vault.entries),
            "hint": vault.hint,
            "data_path": str(self.vault_path),
            "ui": dict(vault.ui),
        }

    def set_ui_pref(self, key: Any, value: Any) -> dict[str, Any]:
        self._touch()
        if key != "list_width":
            return self._error("不支持的界面设置。")
        if isinstance(value, bool):
            return self._error("列表宽度格式错误。")
        try:
            width = int(value)
        except (TypeError, ValueError):
            return self._error("列表宽度格式错误。")
        if not 280 <= width <= 480:
            return self._error("列表宽度需要在 280–480 之间。")
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            previous = vault.ui.get("list_width")
            vault.ui["list_width"] = width
            try:
                vault.save()
            except (OSError, ValueError) as exc:
                if previous is None:
                    vault.ui.pop("list_width", None)
                else:
                    vault.ui["list_width"] = previous
                return self._error(f"保存界面设置失败：{exc}")
        return {"ok": True, "list_width": width}

    def lock(self) -> dict[str, Any]:
        self._touch()
        with self._lock:
            self.vault = None
            self._lock_reason = ""
        self.clipboard.clear_if_ours()
        return {"ok": True}

    def touch(self) -> dict[str, Any]:
        self._touch()
        return {"ok": True}

    # ----- 记录 ----------------------------------------------------------

    def list_entries(self) -> dict[str, Any]:
        self._touch()
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            return {"ok": True, "entries": sorted_meta(vault.entries)}

    def test_connection(self, entry_id: Any) -> dict[str, Any]:
        self._touch()
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            entry = self._find_entry(entry_id)
            if entry is None:
                return self._error("找不到这条记录。")
            snapshot = core.Entry(
                name=entry.name,
                alias=entry.alias,
                provider_id=entry.provider_id,
                plan_id=entry.plan_id,
                secret=entry.secret,
                service=entry.service,
                username=entry.username,
                url=entry.url,
                base_url=entry.base_url,
                base_url_anthropic=entry.base_url_anthropic,
                notes=entry.notes,
                tags=list(entry.tags),
                id=entry.id,
            )
        try:
            result = _test_entry(snapshot)
        except Exception:
            log_exception()
            return self._error("测试连接时发生错误，请稍后重试。")

        checked_at = core.utc_now_str()
        result["checked_at"] = checked_at
        with self._lock:
            vault = self._require_unlocked()
            if vault is not None:
                entry = self._find_entry(entry_id)
                if entry is not None:
                    entry.updated_at = checked_at
                    try:
                        vault.save()
                    except (OSError, ValueError):
                        pass
        return result

    def test_draft(self, payload: Any) -> dict[str, Any]:
        self._touch()
        if not isinstance(payload, dict):
            return self._error("记录格式错误。")
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            entry_id = payload.get("id")
            existing = self._find_entry(entry_id) if isinstance(entry_id, str) else None
            existing_secret = existing.secret if existing is not None else ""
        secret = clean_text(payload.get("secret"), 200_000)
        if not secret:
            secret = existing_secret
        if not secret:
            return self._error("请先填写 API Key。")
        draft = core.Entry(
            name=clean_text(payload.get("name"), 200).strip() or "未命名测试",
            alias=clean_text(payload.get("alias"), 100).strip(),
            provider_id=clean_text(payload.get("provider_id"), 60).strip(),
            plan_id=clean_text(payload.get("plan_id"), 80).strip(),
            secret=secret,
            service=clean_text(payload.get("service"), 300).strip(),
            username=clean_text(payload.get("username"), 300).strip(),
            url=clean_text(payload.get("url"), 1_000).strip(),
            base_url=clean_text(payload.get("base_url"), 1_000).strip(),
            base_url_anthropic=clean_text(payload.get("base_url_anthropic"), 1_000).strip(),
            notes=clean_text(payload.get("notes"), 100_000),
            tags=clean_tags(payload.get("tags")),
        )
        try:
            return _test_entry(draft)
        except Exception:
            log_exception()
            return self._error("测试连接时发生错误，请稍后重试。")

    def preview_import(self, text: Any) -> dict[str, Any]:
        self._touch()
        raw = clean_text(text, 3_000_000)
        with self._lock:
            if self._require_unlocked() is None:
                return self._error("保险库已锁定。")
        items, errors = core.parse_import_text(raw)
        if len(items) > 500:
            return self._error("一次最多导入 500 条记录。")
        preview = [
            {
                "line": item["line"],
                "name": item["name"],
                "preview": item["preview"],
            }
            for item in items
        ]
        return {
            "ok": True,
            "items": preview,
            "errors": errors[:100],
            "total": len(items),
            "skipped": len(errors),
        }

    def import_entries(self, text: Any) -> dict[str, Any]:
        self._touch()
        raw = clean_text(text, 3_000_000)
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            items, errors = core.parse_import_text(raw)
            if not items:
                return self._error("没有识别到可导入的记录。请检查名称和分隔符。")
            if len(items) > 500:
                return self._error("一次最多导入 500 条记录。")

            created: list[core.Entry] = []
            for item in items:
                entry = core.Entry(
                    name=str(item["name"]),
                    secret=str(item["secret"]),
                )
                vault.entries.append(entry)
                created.append(entry)
            try:
                vault.save()
            except (OSError, ValueError) as exc:
                created_ids = {entry.id for entry in created}
                vault.entries = [
                    entry for entry in vault.entries if entry.id not in created_ids
                ]
                return self._error(f"导入失败：{exc}")
            return {
                "ok": True,
                "count": len(created),
                "skipped": len(errors),
                "ids": [entry.id for entry in created],
                "entries": sorted_meta(vault.entries),
            }

    def save_entry(self, payload: Any) -> dict[str, Any]:
        self._touch()
        if not isinstance(payload, dict):
            return self._error("记录格式错误。")
        name = clean_text(payload.get("name"), 200).strip()
        if not name:
            return self._error("请填写名称。")

        common_values = {
            "name": name,
            "alias": clean_text(payload.get("alias"), 100).strip(),
            "provider_id": clean_text(payload.get("provider_id"), 60).strip(),
            "plan_id": clean_text(payload.get("plan_id"), 80).strip(),
            "service": clean_text(payload.get("service"), 300).strip(),
            "username": clean_text(payload.get("username"), 300).strip(),
            "url": clean_text(payload.get("url"), 1_000).strip(),
            "base_url": clean_text(payload.get("base_url"), 1_000).strip(),
            "base_url_anthropic": clean_text(payload.get("base_url_anthropic"), 1_000).strip(),
            "notes": clean_text(payload.get("notes"), 100_000),
            "tags": clean_tags(payload.get("tags")),
        }
        incoming_secret = clean_text(payload.get("secret"), 200_000)
        clear_secret = bool(payload.get("clear_secret"))
        entry_id = payload.get("id")
        entry_id = entry_id if isinstance(entry_id, str) else None

        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")

            if entry_id:
                existing = next(
                    (item for item in vault.entries if item.id == entry_id), None
                )
                if existing is None:
                    return self._error("找不到要编辑的记录。")
                index = vault.entries.index(existing)
                if clear_secret:
                    secret_value = ""
                elif incoming_secret:
                    secret_value = incoming_secret
                else:
                    # 编辑时留空表示保持原密钥，避免把界面上的掩码误保存成空值。
                    secret_value = existing.secret
                updated = core.Entry(
                    id=existing.id,
                    created_at=existing.created_at,
                    updated_at=core.utc_now_str(),
                    secret=secret_value,
                    **common_values,
                )
                vault.entries[index] = updated
                try:
                    vault.save()
                except (OSError, ValueError) as exc:
                    vault.entries[index] = existing
                    return self._error(f"保存失败：{exc}")
                return {"ok": True, "entry": entry_meta(updated)}

            created = core.Entry(secret=incoming_secret, **common_values)
            vault.entries.append(created)
            try:
                vault.save()
            except (OSError, ValueError) as exc:
                try:
                    vault.entries.remove(created)
                except ValueError:
                    pass
                return self._error(f"保存失败：{exc}")
            return {"ok": True, "entry": entry_meta(created)}

    def delete_entry(self, entry_id: Any) -> dict[str, Any]:
        self._touch()
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            entry = self._find_entry(entry_id)
            if entry is None:
                return self._error("找不到这条记录。")
            index = vault.entries.index(entry)
            vault.entries.pop(index)
            try:
                vault.save()
            except (OSError, ValueError) as exc:
                vault.entries.insert(index, entry)
                return self._error(f"删除失败：{exc}")
            return {"ok": True}

    def change_password(
        self, current: Any, new_password: Any, hint: Any = ""
    ) -> dict[str, Any]:
        self._touch()
        current = current if isinstance(current, str) else ""
        new_password = new_password if isinstance(new_password, str) else ""
        with self._lock:
            vault = self._require_unlocked()
            if vault is None:
                return self._error("保险库已锁定。")
            if not vault.verify_password(current):
                return self._error("当前主密码不正确。")
            if len(new_password) < core.MIN_PASSWORD_LEN:
                return self._error(
                    f"新主密码至少需要 {core.MIN_PASSWORD_LEN} 个字符。"
                )
            try:
                vault.change_password(new_password, clean_text(hint, 200))
            except ValueError as exc:
                return self._error(str(exc))
            except Exception:
                log_exception()
                return self._error("修改主密码失败，原密码仍然有效。")
            self._last_activity = time.monotonic()
            return {"ok": True}

    # ----- 剪贴板 / 链接 --------------------------------------------------

    def copy_secret(self, entry_id: Any) -> dict[str, Any]:
        self._touch()
        with self._lock:
            if self._require_unlocked() is None:
                return self._error("保险库已锁定。")
            entry = self._find_entry(entry_id)
            if entry is None:
                return self._error("找不到这条记录。")
            if not entry.secret:
                return self._error("这条记录没有填写密钥。")
            secret = entry.secret
        try:
            self.clipboard.copy(secret, auto_clear=True)
        except RuntimeError as exc:
            return self._error(str(exc))
        return {
            "ok": True,
            "message": f"已复制“{entry.name}”的密钥",
            "seconds": core.CLIPBOARD_CLEAR_SECONDS,
        }

    def copy_text(self, text: Any) -> dict[str, Any]:
        self._touch()
        text = clean_text(text, 10_000)
        if not text:
            return self._error("没有可复制的内容。")
        try:
            self.clipboard.copy(text, auto_clear=False)
        except RuntimeError as exc:
            return self._error(str(exc))
        return {"ok": True}

    def open_url(self, url: Any) -> dict[str, Any]:
        self._touch()
        target = clean_text(url, 2_000).strip()
        if not target:
            return self._error("没有可打开的网址。")
        if not re.match(r"^[a-z][a-z0-9+.-]*://", target, re.IGNORECASE):
            target = "https://" + target
        if not re.match(r"^https?://", target, re.IGNORECASE):
            return self._error("只允许打开 http/https 网址。")
        try:
            webbrowser.open(target)
        except Exception as exc:
            return self._error(f"无法打开网址：{exc}")
        return {"ok": True}

    # ----- 数据位置 / 备份 / 删除 ----------------------------------------

    def get_data_info(self) -> dict[str, Any]:
        path = self.vault_path
        backup = path.with_name(path.name + ".bak")
        try:
            exists = path.exists()
            size = path.stat().st_size if exists else 0
        except OSError:
            exists = False
            size = 0
        try:
            backup_exists = backup.exists()
            backup_size = backup.stat().st_size if backup_exists else 0
        except OSError:
            backup_exists = False
            backup_size = 0
        with self._lock:
            unlocked = self.vault is not None
            count = len(self.vault.entries) if self.vault else 0
        return {
            "ok": True,
            "path": str(path),
            "folder": str(path.parent),
            "exists": exists,
            "size": size,
            "backup_path": str(backup),
            "backup_exists": backup_exists,
            "backup_size": backup_size,
            "unlocked": unlocked,
            "count": count,
        }

    def open_data_folder(self) -> dict[str, Any]:
        self._touch()
        folder = self.vault_path.parent
        try:
            folder.mkdir(parents=True, exist_ok=True)
            if sys.platform == "win32":
                os.startfile(str(folder))  # type: ignore[attr-defined]
            else:
                webbrowser.open(folder.as_uri())
        except OSError as exc:
            return self._error(f"无法打开文件夹：{exc}")
        return {"ok": True}

    def backup(self) -> dict[str, Any]:
        self._touch()
        source = self.vault_path
        if not source.exists():
            return self._error("还没有可备份的保险库文件。")
        if self.window is None:
            return self._error("窗口尚未就绪。")
        try:
            result = self.window.create_file_dialog(
                webview.FileDialog.SAVE,
                directory=str(source.parent),
                save_filename=f"vault-backup-{datetime.now():%Y%m%d}.bin",
                file_types=("API Key Vault 备份 (*.bin)", "所有文件 (*.*)"),
            )
        except Exception as exc:
            log_exception()
            return self._error(f"无法打开保存对话框：{exc}")
        if not result:
            return {"ok": False, "cancelled": True}
        target = Path(result[0] if isinstance(result, (list, tuple)) else result)
        try:
            if target.resolve() == source.resolve():
                return self._error("不能覆盖正在使用的保险库文件。")
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
        except OSError as exc:
            return self._error(f"备份失败：{exc}")
        return {"ok": True, "path": str(target)}

    def delete_all_data(self, phrase: Any) -> dict[str, Any]:
        self._touch()
        if clean_text(phrase, 20).strip() != "删除":
            return self._error("请输入“删除”两个字以确认。")
        with self._lock:
            self.vault = None
            self._lock_reason = ""
        self.clipboard.clear_if_ours()
        targets = [
            self.vault_path,
            self.vault_path.with_name(self.vault_path.name + ".bak"),
        ]
        try:
            targets.extend(sorted(self.vault_path.parent.glob(".vault-*.tmp")))
        except OSError:
            pass
        errors: list[str] = []
        for target in targets:
            try:
                if target.exists():
                    target.unlink()
            except OSError as exc:
                errors.append(f"{target.name}：{exc}")
        if errors:
            log_exception("删除数据失败：\n" + "\n".join(errors))
            return {
                "ok": False,
                "error": "部分文件删除失败：\n" + "\n".join(errors),
            }
        return {"ok": True}

    # ----- 从后端收取的错误 ------------------------------------------------

    def report_js_error(self, message: Any) -> dict[str, Any]:
        text = clean_text(message, 4_000)
        if text:
            log_exception("前端错误：\n" + text)
        return {"ok": True}


# ---------------------------------------------------------------------------
# 应用启动
# ---------------------------------------------------------------------------

def enable_dpi_awareness() -> None:
    if sys.platform != "win32":
        return
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(1)
    except Exception:
        try:
            ctypes.windll.user32.SetProcessDPIAware()
        except Exception:
            pass


def acquire_single_instance(vault_path: Path) -> Any:
    if sys.platform != "win32":
        return None
    try:
        digest = hashlib.sha256(
            str(vault_path.resolve()).lower().encode("utf-8")
        ).hexdigest()[:16]
        name = f"Local\\ApiKeyVault-{digest}"
        kernel32 = ctypes.windll.kernel32
        kernel32.CreateMutexW.restype = ctypes.c_void_p
        handle = kernel32.CreateMutexW(None, False, name)
        if not handle:
            return None
        if kernel32.GetLastError() == ERROR_ALREADY_EXISTS:
            kernel32.CloseHandle(handle)
            show_error(
                "API Key Vault 已经在运行。\n\n请先关闭已打开的窗口，再重新启动。"
            )
            raise SystemExit(0)
        return handle
    except SystemExit:
        raise
    except Exception:
        return None


def primary_screen() -> Any:
    try:
        screens = list(webview.screens)
        for screen in screens:
            if int(screen.x) == 0 and int(screen.y) == 0:
                return screen
        if screens:
            return max(screens, key=lambda item: item.width * item.height)
    except Exception:
        pass
    return None


def window_size() -> tuple[int, int]:
    try:
        screen = primary_screen()
        if screen is None:
            screen = max(webview.screens, key=lambda item: item.width * item.height)
        width = min(1240, max(1000, int(screen.width * 0.78)))
        height = min(830, max(660, int(screen.height * 0.80)))
        return width, height
    except Exception:
        return 1180, 760


class _RECT(ctypes.Structure):
    _fields_ = [
        ("left", ctypes.c_long),
        ("top", ctypes.c_long),
        ("right", ctypes.c_long),
        ("bottom", ctypes.c_long),
    ]


def _centered_window_position(
    work: _RECT, window_rect: _RECT, visible_rect: _RECT | None = None
) -> tuple[int, int]:
    """按可见窗口区域计算在主屏工作区居中时的窗口外框左上角坐标。"""
    visible = visible_rect or window_rect
    visible_width = visible.right - visible.left
    visible_height = visible.bottom - visible.top
    target_left = work.left + max(0, (work.right - work.left - visible_width) // 2)
    target_top = work.top + max(0, (work.bottom - work.top - visible_height) // 2)
    return (
        target_left - (visible.left - window_rect.left),
        target_top - (visible.top - window_rect.top),
    )


def center_window_on_primary(window: webview.Window) -> None:
    """把启动窗口放到主屏工作区正中（物理像素，按可见边框计算，避开任务栏）。"""
    if sys.platform != "win32":
        return
    try:
        hwnd = ctypes.c_void_p(int(window.native.Handle.ToInt64()))
        user32 = ctypes.windll.user32
        user32.SystemParametersInfoW.argtypes = [
            ctypes.c_uint,
            ctypes.c_uint,
            ctypes.POINTER(_RECT),
            ctypes.c_uint,
        ]
        user32.SystemParametersInfoW.restype = ctypes.c_bool
        user32.GetWindowRect.argtypes = [ctypes.c_void_p, ctypes.POINTER(_RECT)]
        user32.GetWindowRect.restype = ctypes.c_bool
        user32.SetWindowPos.argtypes = [
            ctypes.c_void_p,
            ctypes.c_void_p,
            ctypes.c_int,
            ctypes.c_int,
            ctypes.c_int,
            ctypes.c_int,
            ctypes.c_uint,
        ]
        user32.SetWindowPos.restype = ctypes.c_bool
        work = _RECT()
        rect = _RECT()
        visible = _RECT()
        if not user32.SystemParametersInfoW(0x0030, 0, ctypes.byref(work), 0):
            return
        if not user32.GetWindowRect(hwnd, ctypes.byref(rect)):
            return
        try:
            dwm = ctypes.windll.dwmapi
            dwm.DwmGetWindowAttribute.argtypes = [
                ctypes.c_void_p,
                ctypes.c_uint,
                ctypes.c_void_p,
                ctypes.c_uint,
            ]
            dwm.DwmGetWindowAttribute.restype = ctypes.c_long
            # DWMWA_EXTENDED_FRAME_BOUNDS = 9：去掉 Win10/11 不可见的缩放边框
            if dwm.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(visible), ctypes.sizeof(visible)) != 0:
                visible = rect
        except Exception:
            visible = rect
        x, y = _centered_window_position(work, rect, visible)
        # SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE
        user32.SetWindowPos(hwnd, None, x, y, 0, 0, 0x0001 | 0x0004 | 0x0010)
    except Exception:
        pass


def on_window_shown(window: webview.Window) -> None:
    center_window_on_primary(window)
    apply_window_chrome(window)


def _colorref(hex_color: str) -> int:
    value = hex_color.lstrip("#")
    red = int(value[0:2], 16)
    green = int(value[2:4], 16)
    blue = int(value[4:6], 16)
    return (blue << 16) | (green << 8) | red


def apply_window_chrome(window: webview.Window) -> None:
    """Match the Windows title bar to the light paper interface."""
    if sys.platform != "win32":
        return
    try:
        hwnd = int(window.native.Handle.ToInt32())
        dwm = ctypes.windll.dwmapi

        def set_int(attribute: int, value: int) -> None:
            data = ctypes.c_int(value)
            dwm.DwmSetWindowAttribute(hwnd, attribute, ctypes.byref(data), ctypes.sizeof(data))

        # DWMWA_USE_IMMERSIVE_DARK_MODE, DWMWA_BORDER_COLOR,
        # DWMWA_CAPTION_COLOR, DWMWA_TEXT_COLOR, DWMWA_WINDOW_CORNER_PREFERENCE
        set_int(20, 0)
        set_int(34, _colorref("#E4E0D6"))
        set_int(35, _colorref("#F2F0EA"))
        set_int(36, _colorref("#3E433C"))
        set_int(33, 2)
    except Exception:
        # Custom title bar colors are optional; older Windows versions can ignore them.
        pass


def install_exception_hook() -> None:
    def hook(exc_type: type[BaseException], exc: BaseException, tb: Any) -> None:
        text = "".join(traceback.format_exception(exc_type, exc, tb))
        try:
            path = error_log_path()
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")
        except OSError:
            pass
        show_error(f"API Key Vault 遇到错误：\n{exc}\n\n详细信息已写入日志。")

    sys.excepthook = hook


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="本地加密的 API Key 管理器")
    parser.add_argument(
        "--vault",
        type=Path,
        default=None,
        help=f"保险库文件路径（默认：{core.default_vault_path()}）",
    )
    parser.add_argument(
        "--selftest",
        action="store_true",
        help="运行加密与存储自检后退出",
    )
    args = parser.parse_args(argv)

    if args.selftest:
        core.run_selftest()
        return

    install_exception_hook()
    enable_dpi_awareness()
    vault_path = (args.vault or core.default_vault_path()).expanduser()
    mutex_handle = acquire_single_instance(vault_path)

    api = Api(vault_path)
    width, height = window_size()
    screen = primary_screen()
    index = resource_root() / "webui" / "index.html"
    if not index.exists():
        show_error("界面文件缺失，无法启动。请重新下载完整的 APIKeyVault.exe。")
        raise SystemExit(1)

    icon = app_icon_path()
    window = webview.create_window(
        core.APP_TITLE,
        url=index.as_uri(),
        js_api=api,
        width=width,
        height=height,
        screen=screen,
        min_size=(980, 640),
        background_color="#F2F0EA",
        text_select=True,
        zoomable=False,
        confirm_close=False,
    )
    api.attach(window)
    window.events.shown += on_window_shown

    try:
        webview.start(
            icon=str(icon) if icon.exists() else None,
            debug=False,
            private_mode=True,
        )
    finally:
        api._stop.set()
        api.clipboard.clear_if_ours()
        if mutex_handle and sys.platform == "win32":
            try:
                ctypes.windll.kernel32.CloseHandle(mutex_handle)
            except Exception:
                pass


if __name__ == "__main__":
    main()
