# -*- coding: utf-8 -*-
"""额度重置时间解析、旧标签迁移、窗口居中计算的回归测试。

运行：
    .venv\\Scripts\\python.exe -m unittest discover -s tests -v
"""

from __future__ import annotations

import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import vault_core as core  # noqa: E402
import vault_web as web  # noqa: E402


class FakeHttp:
    def __init__(self, payload: object, status: int = 200) -> None:
        self.payload = payload
        self.status = status
        self.calls: list[tuple[str, str]] = []

    def __call__(self, method: str, url: str, headers: dict, secret: str = "") -> dict:
        self.calls.append((method, url))
        return {
            "http_status": self.status,
            "payload": self.payload,
            "text": "",
            "latency": 12,
            "error": "",
        }


def rows_by_label(result: dict) -> dict[str, dict]:
    return {row["label"]: row for row in result["quota"]}


class QuotaParsingTests(unittest.TestCase):
    def setUp(self) -> None:
        self._original_http = web._http_request

    def tearDown(self) -> None:
        web._http_request = self._original_http

    def patch(self, payload: object, status: int = 200) -> FakeHttp:
        fake = FakeHttp(payload, status)
        web._http_request = fake
        return fake

    # ----- OpenCode Go（官方 V2 文档：rolling / weekly / monthly + resetsAt） -----

    def test_opencode_go_parses_all_three_resets(self) -> None:
        self.patch(
            {
                "usage": {
                    "rolling": {"status": "ok", "percent": 30, "resetsAt": "2026-11-21T15:00:00.000Z"},
                    "weekly": {"status": "rate-limited", "percent": 100, "resetsAt": "2026-11-23T00:00:00.000Z"},
                    "monthly": {"status": "ok", "percent": 50, "resetsAt": "2026-12-01T00:00:00.000+00:00"},
                }
            }
        )
        result = web._test_opencode("oc_sk_test", core.Entry(name="t", secret="x", plan_id="go"))
        rows = rows_by_label(result)
        self.assertEqual(result["status"], "warning")
        self.assertEqual(rows["5 小时窗口"]["resets_at"], "2026-11-21T15:00:00Z")
        self.assertEqual(rows["周窗口"]["resets_at"], "2026-11-23T00:00:00Z")
        self.assertEqual(rows["月额度"]["resets_at"], "2026-12-01T00:00:00Z")
        self.assertEqual(rows["月额度"]["value"], "剩余 50%（已用 50%）")

    def test_missing_reset_field_is_not_invented(self) -> None:
        self.patch({"usage": {"rolling": {"status": "ok", "percent": 10}}})
        result = web._test_opencode("k", core.Entry(name="t", secret="x", plan_id="go"))
        self.assertNotIn("resets_at", result["quota"][0])

    # ----- Kimi Code：旧 usage 结构 + 新 usages 结构 -----

    def test_kimi_code_old_shape(self) -> None:
        self.patch(
            {
                "usage": {"limit": "100", "remaining": "60", "resetTime": "2026-09-21T03:17:42Z"},
                "limits": [
                    {
                        "detail": {
                            "limit": "100",
                            "used": "1",
                            "remaining": "99",
                            "resetTime": "2026-09-14T10:17:42.979529Z",
                        }
                    }
                ],
            }
        )
        result = web._test_kimi_code(
            "sk-kimi-test", core.Entry(name="t", secret="x", base_url="https://api.kimi.com/coding/v1")
        )
        rows = rows_by_label(result)
        self.assertEqual(rows["5 小时窗口"]["resets_at"], "2026-09-14T10:17:42Z")
        self.assertEqual(rows["周窗口"]["resets_at"], "2026-09-21T03:17:42Z")
        self.assertEqual(rows["周窗口"]["value"], "剩余 60%（60/100）")

    def test_kimi_code_new_shape_limits_without_remaining_and_usages(self) -> None:
        # 结构来自公开 issue 的实测响应：limits 只有 limit + used，usages 提供周/月窗口
        self.patch(
            {
                "limits": [
                    {
                        "window": {"duration": 300, "timeUnit": "TIME_UNIT_MINUTE"},
                        "detail": {"limit": "100", "used": "100", "resetTime": "2026-09-22T12:22:15.593402Z"},
                    }
                ],
                "usages": {
                    "limit_5h": {"used_ratio": 0, "reset_time": "2026-09-22T12:22:15Z"},
                    "limit_7d": {"used_ratio": 0.25, "reset_time": "2026-09-29T00:00:00Z"},
                    "limit_month_total": {"used_ratio": 0.0795, "reset_time": "2026-10-22T00:00:00Z"},
                    "limit_month_code": {"used_ratio": 1, "reset_time": "2026-10-22T00:00:00Z"},
                },
            }
        )
        result = web._test_kimi_code("k", core.Entry(name="t", secret="x", base_url="https://api.kimi.com/coding/v1"))
        rows = rows_by_label(result)
        # limits 的绝对值优先；usages.limit_5h 与它矛盾时不能用它覆盖
        self.assertEqual(rows["5 小时窗口"]["value"], "剩余 0%（0/100）")
        self.assertEqual(rows["5 小时窗口"]["status"], "warning")
        self.assertEqual(rows["5 小时窗口"]["resets_at"], "2026-09-22T12:22:15Z")
        self.assertEqual(rows["周窗口"]["value"], "剩余 75%（已用 25%）")
        self.assertEqual(rows["周窗口"]["resets_at"], "2026-09-29T00:00:00Z")
        self.assertEqual(rows["月额度（总额）"]["value"], "剩余 92%（已用 8%）")
        self.assertEqual(rows["月额度（总额）"]["resets_at"], "2026-10-22T00:00:00Z")
        self.assertEqual(rows["月额度（Code）"]["status"], "warning")
        self.assertEqual(result["status"], "warning")

    def test_kimi_code_usages_only(self) -> None:
        self.patch(
            {
                "usages": {
                    "limit_5h": {"used_ratio": 0.1, "reset_time": "2026-09-22T12:22:15Z"},
                    "limit_7d": {"used_ratio": 0.2, "reset_time": "2026-09-29T00:00:00Z"},
                }
            }
        )
        result = web._test_kimi_code("k", core.Entry(name="t", secret="x", base_url="https://api.kimi.com/coding/v1"))
        rows = rows_by_label(result)
        self.assertEqual(rows["5 小时窗口"]["value"], "剩余 90%（已用 10%）")
        self.assertEqual(rows["周窗口"]["value"], "剩余 80%（已用 20%）")
        self.assertNotIn("月额度（总额）", rows)

    # ----- MiniMax M Plan：end_time 优先，remains_time 兜底 -----

    def test_minimax_end_time(self) -> None:
        self.patch(
            {
                "base_resp": {"status_code": 0},
                "model_remains": [
                    {
                        "model_name": "general",
                        "current_interval_remaining_percent": 80,
                        "current_weekly_remaining_percent": 60,
                        "end_time": 1796731215319,
                        "weekly_end_time": 1797274352477,
                    }
                ],
            }
        )
        result = web._test_minimax("sk-test", core.Entry(name="t", secret="x", plan_id="m-plan-cn"))
        rows = rows_by_label(result)
        self.assertEqual(rows["general · 5 小时窗口"]["resets_at"], "2026-12-08T12:00:15Z")
        self.assertEqual(rows["general · 周窗口"]["resets_at"], "2026-12-14T18:52:32Z")

    def test_minimax_remains_time_fallback(self) -> None:
        self.patch(
            {
                "base_resp": {"status_code": 0},
                "model_remains": [
                    {
                        "model_name": "general",
                        "current_interval_remaining_percent": 80,
                        "current_weekly_remaining_percent": 60,
                        "remains_time": 5_400_000,
                        "weekly_remains_time": 259_200_000,
                    }
                ],
            }
        )
        before = datetime.now(timezone.utc)
        result = web._test_minimax("sk-test", core.Entry(name="t", secret="x", plan_id="m-plan-cn"))
        after = datetime.now(timezone.utc)
        rows = rows_by_label(result)
        for label, offset in (
            ("general · 5 小时窗口", timedelta(minutes=90)),
            ("general · 周窗口", timedelta(days=3)),
        ):
            resets = rows[label]["resets_at"]
            parsed = datetime.fromisoformat(resets.replace("Z", "+00:00"))
            self.assertGreaterEqual(parsed, (before + offset).replace(microsecond=0))
            self.assertLessEqual(parsed, (after + offset).replace(microsecond=0))

    # ----- 智谱 GLM Coding Plan：nextResetTime -----

    def test_zhipu_next_reset_time(self) -> None:
        self.patch(
            {
                "success": True,
                "data": {
                    "level": "pro",
                    "limits": [
                        {"type": "TIME_LIMIT", "unit": 5, "percentage": 1, "nextResetTime": 1792637746983},
                        {"type": "TOKENS_LIMIT", "unit": 3, "percentage": 2, "nextResetTime": 1790709437300},
                        {"type": "TOKENS_LIMIT", "unit": 6, "percentage": 14, "nextResetTime": 1790909746984},
                    ],
                },
            }
        )
        result = web._test_zhipu_quota(
            "sk-test", core.Entry(name="t", secret="x", base_url="https://open.bigmodel.cn/api/anthropic")
        )
        rows = rows_by_label(result)
        self.assertEqual(set(rows), {"5 小时窗口", "周窗口"})
        self.assertEqual(rows["5 小时窗口"]["resets_at"], "2026-09-29T19:17:17Z")
        self.assertEqual(rows["周窗口"]["resets_at"], "2026-10-02T02:55:46Z")

    # ----- OpenRouter：预算 resets_at -----

    def test_openrouter_budget_resets(self) -> None:
        self.patch(
            {
                "data": {
                    "limit": 50,
                    "limit_reset": "weekly",
                    "limit_remaining": 37.2,
                    "usage": 12.8,
                    "budgets": [
                        {
                            "scope": "key_limit",
                            "limit_usd": 50,
                            "remaining_usd": 37.2,
                            "resets_at": "2026-11-23T00:00:00.000Z",
                        }
                    ],
                    "effective_budget": {
                        "scope": "key_limit",
                        "remaining_usd": 37.2,
                        "reset_interval": "weekly",
                        "resets_at": "2026-11-23T00:00:00.000Z",
                    },
                }
            }
        )
        result = web._test_openrouter("sk-or-test", core.Entry(name="t", secret="x"))
        rows = rows_by_label(result)
        self.assertEqual(rows["Key 剩余额度"]["resets_at"], "2026-11-23T00:00:00Z")
        self.assertEqual(rows["生效预算剩余"]["resets_at"], "2026-11-23T00:00:00Z")

    def test_balance_provider_has_no_reset(self) -> None:
        self.patch(
            {
                "is_available": True,
                "balance_infos": [
                    {"currency": "CNY", "total_balance": "10", "granted_balance": "2", "topped_up_balance": "8"}
                ],
            }
        )
        result = web._test_deepseek("sk-test", core.Entry(name="t", secret="x"))
        self.assertTrue(result["quota"])
        self.assertTrue(all("resets_at" not in row for row in result["quota"]))


class TimeHelperTests(unittest.TestCase):
    def test_iso_from_iso(self) -> None:
        self.assertEqual(web._iso_from_iso("2026-11-21T15:00:00.000Z"), "2026-11-21T15:00:00Z")
        self.assertEqual(web._iso_from_iso("2026-11-21T15:00:00.000+08:00"), "2026-11-21T07:00:00Z")
        self.assertEqual(web._iso_from_iso("2026-09-14T10:17:42.979529Z"), "2026-09-14T10:17:42Z")
        self.assertEqual(web._iso_from_iso("0001-01-01T00:00:00Z"), "")
        self.assertEqual(web._iso_from_iso("not a date"), "")
        self.assertEqual(web._iso_from_iso(""), "")

    def test_iso_from_ms_accepts_ms_seconds_and_rejects_garbage(self) -> None:
        self.assertEqual(web._iso_from_ms("1790709437300"), "2026-09-29T19:17:17Z")
        self.assertEqual(web._iso_from_ms(1790709437), "2026-09-29T19:17:17Z")  # 秒级
        self.assertEqual(web._iso_from_ms(946684800000), "2000-01-01T00:00:00Z")
        self.assertEqual(web._iso_from_ms(946684799000), "")  # 1999 年，超出合理范围
        self.assertEqual(web._iso_from_ms(99999999999), "")  # 既不是合理秒也不是合理毫秒
        self.assertEqual(web._iso_from_ms(0), "")
        self.assertEqual(web._iso_from_ms(None), "")
        self.assertEqual(web._iso_from_ms("abc"), "")

    def test_iso_after_ms(self) -> None:
        before = datetime.now(timezone.utc)
        value = web._iso_after_ms(60_000)
        after = datetime.now(timezone.utc)
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        self.assertGreaterEqual(parsed, (before + timedelta(minutes=1)).replace(microsecond=0))
        self.assertLessEqual(parsed, (after + timedelta(minutes=1)).replace(microsecond=0))
        self.assertEqual(web._iso_after_ms(0), "")
        self.assertEqual(web._iso_after_ms(None), "")
        self.assertEqual(web._iso_after_ms(-5), "")


class TagMigrationTests(unittest.TestCase):
    @staticmethod
    def entry(tags: list[str], provider_id: str = "", plan_id: str = "") -> core.Entry:
        return core.Entry(name="n", secret="x", tags=list(tags), provider_id=provider_id, plan_id=plan_id)

    def test_cleans_template_entries_and_keeps_user_tags(self) -> None:
        with_hints = self.entry(["AI", "LLM", "国内", "订阅", "工作"])
        builtin = self.entry(["AI", "LLM", "工作"], "deepseek", "api")
        custom_provider = self.entry(["AI", "LLM", "工作"], "custom-123", "custom")
        manual_both = self.entry(["AI", "LLM", "工作"])
        only_one = self.entry(["AI", "生产"])
        self.assertTrue(web.clean_legacy_auto_tags([with_hints, builtin, custom_provider, manual_both, only_one]))
        self.assertEqual(with_hints.tags, ["国内", "订阅", "工作"])
        self.assertEqual(builtin.tags, ["工作"])
        self.assertEqual(custom_provider.tags, ["AI", "LLM", "工作"])
        self.assertEqual(manual_both.tags, ["AI", "LLM", "工作"])
        self.assertEqual(only_one.tags, ["AI", "生产"])
        # 再跑一次不应有任何变化
        self.assertFalse(web.clean_legacy_auto_tags([with_hints, builtin, custom_provider, manual_both, only_one]))


class UnlockMigrationTests(unittest.TestCase):
    def test_unlock_migrates_legacy_tags_persists_and_keeps_backup(self) -> None:
        import tempfile

        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "vault.bin"
            vault = core.Vault.create(path, "TestPass123!")
            vault.entries.append(
                core.Entry(
                    name="OpenCode Go",
                    secret="oc_sk_test",
                    tags=["AI", "LLM", "国外", "订阅", "工作"],
                )
            )
            vault.entries.append(
                core.Entry(name="手动记录", secret="k-test", tags=["AI", "LLM", "工作"])
            )
            vault.save()

            api = web.Api(path)
            result = api.unlock("TestPass123!")
            self.assertTrue(result["ok"])
            tags = {item["name"]: item["tags"] for item in result["entries"]}
            self.assertEqual(tags["OpenCode Go"], ["国外", "订阅", "工作"])
            self.assertEqual(tags["手动记录"], ["AI", "LLM", "工作"])
            self.assertTrue(path.with_name(path.name + ".bak").exists())

            reopened = core.Vault.open(path, "TestPass123!")
            persisted = {item.name: item.tags for item in reopened.entries}
            self.assertEqual(persisted, tags)


class WindowPositionTests(unittest.TestCase):
    def test_centered_position(self) -> None:
        work = web._RECT(0, 0, 2560, 1392)
        window = web._RECT(0, 0, 1240, 830)
        self.assertEqual(web._centered_window_position(work, window), (660, 281))

    def test_centered_position_accounts_for_invisible_borders(self) -> None:
        work = web._RECT(0, 0, 2560, 1392)
        window = web._RECT(100, 100, 1100, 700)  # 1000 x 600 外框
        visible = web._RECT(107, 100, 1093, 693)  # 986 x 593 可见区域
        # 可见区域目标左上角 = (787, 399)，外框比可见区域左移 7px、上移 0px
        self.assertEqual(web._centered_window_position(work, window, visible), (780, 399))

    def test_centered_position_clamps_when_window_larger_than_work_area(self) -> None:
        work = web._RECT(0, 0, 1000, 700)
        window = web._RECT(0, 0, 1200, 800)
        self.assertEqual(web._centered_window_position(work, window), (0, 0))


if __name__ == "__main__":
    unittest.main()
