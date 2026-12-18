# API Key Vault

![CI](https://github.com/emmmdty/api-key-vault/actions/workflows/ci.yml/badge.svg)

[简体中文](README.md) | English

A lightweight, clean **local API key vault for Windows**. Every record is encrypted and stored on your own computer; it does not connect to the internet, upload anything, or require an account during normal use. Unlocking the vault runs one automatic key check; beyond that, read-only requests to a provider's official API are only sent when you click **Check connection / Check all keys**. The final product is a single versioned executable, `APIKeyVault-<version>.exe` — double-click to run, no Python installation needed.

![Main window](docs/screenshot-main.png)

![Unlock screen](docs/screenshot-auth.png)

## Getting started

1. Download the latest `APIKeyVault-<version>.exe` from [Releases](https://github.com/emmmdty/api-key-vault/releases) and double-click it. When building from source, run `build_exe.bat` and launch the generated `dist\APIKeyVault-<version>.exe` (`dist\APIKeyVault.exe` in the same folder is an identical copy for local convenience).
2. On first launch, set a master password and add your first API key.
3. On later launches, enter the master password to unlock the vault.

Requirements: Windows 10 / 11 (64-bit) and the **Microsoft Edge WebView2 Runtime**. Windows 11 includes it by default and most Windows 10 machines already have it. If the app reports that WebView2 is missing, install the Evergreen Runtime from [Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).

> This is a personal tool and the executable is not code-signed. On first run Windows SmartScreen may warn about an "unknown publisher"; click **More info → Run anyway**. Friends you share it with will see the same prompt — that is expected.

## Where the data lives

Default location:

```
%APPDATA%\ApiKeyVault\vault.bin
```

Paste `%APPDATA%\ApiKeyVault` into the Explorer address bar to open it directly. A backup file, `vault.bin.bak` (the previous version before each save), sits next to it.

You do not need to remember the path; the app has three shortcuts:

- Top-right `⋯ → Storage & backup…`
- Bottom-left `Storage & backup`
- Bottom of the unlock card: `Storage location`

The **Storage & backup** dialog shows the full path and lets you copy it, open the folder, export a backup, or delete local data.

### Deleting data

In **Storage & backup**, click **Delete local data** and type `删除` ("delete") to confirm:

- Deletes `vault.bin`
- Deletes `vault.bin.bak`
- Clears secrets in memory and the clipboard
- Returns to the **Create vault** screen

Deletion is permanent; back up first. **Deleting the EXE does not delete your data.** To remove everything, delete the data inside the app or remove the `%APPDATA%\ApiKeyVault` folder manually.

## Sharing with others

To share the app, **send only the single `APIKeyVault-<version>.exe` file**.

- `vault.bin` is never bundled into the EXE; every person starts with a fresh, empty vault.
- Each person sets their own master password and their data lives in their own `%APPDATA%\ApiKeyVault`.
- Only one instance may use a given vault at a time, preventing two windows from overwriting each other.
- The recipient needs no Python — only Windows and the WebView2 Runtime.

## Features

- Paper-white and pine-green desktop UI: full-window layout, unified icons, restrained motion, no heavy gradients or decorative animation
- Search names, services, usernames, URLs, tags and notes
- Filter by tag
- Add, edit and delete records
- **Built-in provider and plan templates for common LLM services**: distinguishes subscription keys (Token Plan / Coding Plan) from pay-as-you-go keys, covering OpenCode Go, MiniMax M Plan, Zhipu GLM Coding Plan, Kimi Code, Qwen Token Plan, Baidu Qianfan Token Plan, Volcano Ark Coding Plan, Tencent Cloud Token Plan, iFlytek Astron, StepFun Step Plan, OpenAI, Anthropic, Gemini and other Chinese and international platforms
- **Custom providers**: choose "＋ New custom provider" in the provider dropdown and fill in the name, service, key page and Base URL manually; tick "Save as template" to reuse it later from the dropdown (templates are stored locally and contain no keys)
- Templates fill in the name, service, console URL, **both OpenAI and Anthropic Base URLs**, plan notes and basic tags (**国内/国外** region + **订阅/按量** billing) for the selected plan. All other tags are yours to name (for example Work, Client A, Test). MiniMax, Zhipu, Kimi, Qwen and StepFun templates cover both China and international sites
- **Two Base URLs stored separately**: the detail page shows the OpenAI-compatible and Anthropic-compatible URLs in their own rows, each copyable
- **One-click console link**: open the key page from the external-link button in the editor or by clicking the URL on the detail page
- **Save and check while adding**: the editor's **Save and check** button saves the record first, then validates the key and endpoint; failed checks or network errors never lose your input
- **Connection checks**: check any record's key validity; OpenCode Go, DeepSeek, Kimi, MiniMax, Zhipu Coding Plan, StepFun, OpenRouter and others also return balance or plan quota
- **Detail page shows the last check**: the latest status and quota/balance; the quota block shows **Updated at** (the check time), and for windows with reset times (OpenCode Go 5-hour / weekly / monthly, Kimi Code, MiniMax M Plan, GLM Coding Plan, OpenRouter budgets) shows **Resets at … · remaining …** with a countdown refreshed every 30 seconds and a prompt to re-check once the reset time passes. The footer's "Updated" timestamp refreshes on edits and checks
- **Centered launch window**: opens centered in the primary screen's work area (above the taskbar)
- **Resizable list**: drag the divider between the key list and details; double-click to reset; width is saved locally
- **Auto-check on unlock**: every unlock checks all keys in the background. If everything is fine no dialog appears — just green dots in the list; failures, insufficient balance, rate limits or network errors do show a prompt
- **Check all / remove invalid keys**: batch-check every record and only mark keys as invalid when the provider explicitly returns 401 / 403; insufficient balance or rate limits never cause deletion
- **Privacy mode / privacy alias**: show only aliases and hide providers, key previews, accounts, key pages, API URLs, tags and notes; aliases are user-defined and all data stays in the encrypted vault
- **Batch import**: import many API keys from plain text at once
- **Keys are masked**: only the first and last characters are shown; click the mask or Copy to copy the full value
- Quick copy button appears when hovering a list row
- **Clipboard auto-clears 30 seconds after copying** (unless you copied something else in the meantime)
- **Auto-lock after 5 minutes idle**, or press `Ctrl+L` to lock immediately
- Changing the master password re-encrypts the whole vault with the new password
- Saving automatically keeps the previous version in `vault.bin.bak`
- Data location is visible and can be opened, copied, exported as a backup or securely deleted

> The UI never displays the full key. The complete value remains encrypted in the vault and is copied to the clipboard via Copy; the editor never fills in the old secret, so keys never appear in inputs or on screen.

> **Provider templates** were compiled from official documentation as of December 2026 and cover MiniMax M Plan (CN / Global), GLM Coding Plan (CN / Global), Kimi Code (CN / Global), Qwen Token Plan, Baidu Token Plan, Volcano Ark Coding Plan, Tencent Cloud Token Plan, iFlytek Astron Coding Plan, StepFun Step Plan (CN / Global) and more. Templates only store names, console URLs, API Base URLs, plan notes and basic tags — never hard-coded prices or quota. Plan names, prices and domains change; always confirm on the official site before ordering or integrating.

### Connection check coverage

Each record's detail page has a **Check connection** button, and the top bar has **Check all keys**. Unlocking the vault also triggers one background check. A check only uses that record's key to send read-only requests to the provider's official API. When everything is fine no prompt appears — just green dots in the list.

| Capability | Supported providers |
| --- | --- |
| Key validity | OpenAI, Anthropic, Gemini, xAI, Mistral, Cohere, Groq, OpenRouter, Together, DeepSeek, Kimi, MiniMax, Zhipu GLM, Qwen, Baidu Qianfan, Volcano Ark, Tencent Cloud, iFlytek Spark, StepFun, SiliconFlow, SenseNova, Baichuan, Azure OpenAI and more |
| Balance / plan quota | OpenCode Go (5-hour / weekly / monthly windows), DeepSeek (balance), Kimi Open Platform (balance), Kimi Code (5-hour / weekly windows), MiniMax M Plan (5-hour / weekly windows), MiniMax PAYG (balance), Zhipu Coding Plan (5-hour / weekly windows), StepFun (account balance), OpenRouter (key limit / usage) |
| Quota reset times | OpenCode Go (`rolling` / `weekly` / `monthly` reset times; `monthly` is the monthly subscription cycle's reset / expiry reference), Kimi Code, MiniMax M Plan, Zhipu Coding Plan, OpenRouter (budget reset time); balance-only APIs have no reset time |
| No free auth endpoint | Perplexity requires sending a minimal request to verify, so it is not checked automatically |

> Longer paid terms (for example OpenCode Go's 3 / 6 / 12-month terms) have no public key-based API; the monthly quota reset time is the best available reference for the current cycle. The actual renewal / expiry date lives in the provider's console Billing page.

> Alibaba Cloud Bailian Token Plan, Baidu Token Plan and Tencent Token Plan do not currently expose a public endpoint that reads plan quota with only an `sk-sp-` key (Alibaba requires AccessKey signing), so those platforms can only verify key validity, not remaining quota. Insufficient balance, rate limits and network errors are never treated as an "invalid key", so keys are not deleted by mistake.

### Only key-based records

This tool does not manage account-login subscriptions such as ChatGPT, Claude or Gemini, and never asks you to sign in or import OAuth tokens. Every record is an API key; pay-as-you-go keys and plan keys (Token Plan / Coding Plan) can both be stored and checked normally.

![Batch import](docs/screenshot-import.png)

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+N` | New record |
| `Ctrl+I` | Batch import |
| `Ctrl+F` | Search |
| `Ctrl+E` | Edit current record |
| `Ctrl+C` | Copy the selected key when the list / detail pane has focus |
| `Ctrl+L` | Lock immediately |
| `↑` / `↓` | Move between records |
| `Ctrl+Enter` | Save in the editor |
| `Esc` | Close modal / clear search |

## Batch import format

Click **Import** in the top-right corner (or press `Ctrl+I`) and paste multiple lines. Each line is:

```
Name + separator + API key
```

Examples:

```
OpenAI: sk-proj-xxxxxxxx
GitHub - ghp_xxxxxxxx
Anthropic。sk-ant-xxxxxxxx
Cloudflare|cf_xxxxxxxx
SomeName	key-xxxxxxxx
```

Supported separators: colon (`:` / `：`), dash (`-` / `—` / `–`), period (`.` / `。`), pipe (`|`), tab, semicolon and equals sign. Lines starting with `#` are ignored; up to 500 records per import.

Pasted text is parsed locally and previewed with keys masked to first/last characters. Unrecognized lines are marked with their line number and skipped without blocking the rest.

## Backup and restore

**Recommended:** **Storage & backup → Export backup**, then choose where to save the encrypted backup file.

You can also copy `vault.bin` directly. To restore:

1. Close the app.
2. Put the backup file back at `%APPDATA%\ApiKeyVault\vault.bin`.
3. Unlock with the master password that was used when the backup was created.

The automatic backup `vault.bin.bak` is the version before the last save; if the main file is damaged, try renaming `.bak` to `vault.bin`. A forgotten master password cannot be recovered — there is no backdoor.

## Security design

- **AES-256-GCM** authenticated encryption over the whole record list at once.
- The master password derives a 256-bit key with **scrypt** (N=32768, r=8, p=1, random salt); the password itself is never written to disk.
- Every save uses a fresh random nonce; writes use a temporary file plus atomic replace and keep the previous version as a backup.
- Unlocked keys and records live only in memory and are discarded on lock or close.
- The UI only shows the first/last characters of a key; the full value is never displayed, and the editor never pre-fills it, to avoid shoulder surfing and accidental saves.
- **Privacy mode**: only aliases are shown; providers, key previews, accounts, key pages, API URLs, tags and notes are hidden. Privacy mode is a display-layer protection — aliases and all fields remain in the encrypted `vault.bin`.
- Privacy mode cannot change a key's own format: if someone already has the full key, its prefix (such as `sk-ant-`, `sk-proj-`, `gsk_`) may still hint at the provider. The app can only avoid showing names, URLs and notes.
- Clipboard auto-clears 30 seconds after copying; password inputs are masked by default.
- No telemetry and no background sync. The backend only sends read-only requests with a record's key to that provider's official API on the automatic unlock check or when you click **Check connection / Check all keys**; checks never upload the vault file and never write keys to logs.
- Custom provider templates live in local localStorage and contain only names, services and Base URLs — no keys. Real records stay in the encrypted `vault.bin`.
- No cloud sync, no account, no telemetry.

### What this does not protect against

It protects against the "vault file copied off the machine / computer lost and inspected offline" scenario. It cannot defend against malware, keyloggers or screen-capture tools that already control your Windows session, and it is not a replacement for your Windows password, BitLocker or Windows Hello.

## Running from source / building

Requires Python 3.10+:

```bat
setup.bat        :: create .venv, install dependencies, run the crypto self-test
run.bat          :: launch from source
build_exe.bat    :: build dist\APIKeyVault-<version>.exe with PyInstaller (also keeps dist\APIKeyVault.exe)
```

The version comes from `APP_VERSION` in `vault_core.py`; `version_info.txt` and the default in `webui/app.js` must match it. Pushing a `v<version>` tag makes GitHub Actions run the self-test and regression tests, build the EXE and automatically create a Release with `APIKeyVault-<version>.exe`; CI fails if the tag name and `APP_VERSION` do not match.

Repository layout:

```
vault_core.py      encryption, data model, local storage (no GUI, self-testable)
vault_web.py       WebView desktop entry, frontend API, Windows clipboard
webui/             index.html / styles.css / app.js
tests/             quota parsing / tag rules / centering / frontend quota block tests
.github/workflows/ci.yml  GitHub Actions: self-test, tests, versioned EXE build, auto Release on tags
assets/app.ico     application icon
requirements.txt   runtime dependencies
requirements-dev.txt  build dependencies
version_info.txt   EXE version resources
README.md          Chinese README
README.en.md       English README
```

Core self-test and tests (no GUI):

```bat
.venv\Scripts\python.exe vault_core.py
.venv\Scripts\python.exe -m unittest discover -s tests -v
node tests\test_quota_ui.js
```

To use a custom data location (for example on a USB drive):

```bat
APIKeyVault-<version>.exe --vault D:\Backup\my-vault.bin
```

Avoid keeping `vault.bin` next to the EXE when sharing; the default `%APPDATA%` location keeps the program separate from the data.

## FAQ

**I forgot my master password.**
It cannot be recovered. Open **Storage location** on the unlock screen to delete the local vault and start over. The password hint is only a hint and is not used for decryption.

**How do I see the full API key?**
By design the full value is never displayed. Click the masked value on the detail page or the Copy button to copy it to the clipboard; it clears after 30 seconds, so people looking over your shoulder never see it.

**How do I replace or clear an existing API key?**
Open Edit and paste the new key into the key field; saving replaces it. Leaving the field empty keeps the existing key; tick **Clear existing key** to remove it.

**Why does the first launch take a few seconds?**
The single-file EXE unpacks its bundled runtime and initializes WebView2, so you will see a splash screen for a few seconds. That is normal, not a freeze.

**If I move the EXE to another folder, is my data still there?**
Yes. Data always lives in `%APPDATA%\ApiKeyVault`, independent of the EXE's location. To move to another computer, bring `vault.bin` with you.

**No window / blank window after double-clicking?**
Make sure the WebView2 Runtime is installed. You can also run `.venv\Scripts\python.exe vault_web.py` from source to see error output. Errors are written to `%APPDATA%\ApiKeyVault\vault_error.log`.

**Does it sync to the cloud?**
No. There is no cloud account and it does not connect on its own. Read-only requests to providers are only made during the unlock check or when you click **Check connection / Check all keys**; opening a URL hands it to your system browser. `vault.bin` itself is encrypted, and syncing it with a cloud drive is your choice.

**Can several people share one vault?**
It is designed for a single user. The same EXE and `vault.bin` can be shared if you also share the master password, but running multiple instances at once is not recommended; the app already enforces a single instance per data file.

**Why is the EXE so large?**
The single-file EXE bundles the Python runtime, the WebView2 binding and the crypto library — about 17 MB. There is no separate installer or background service.
