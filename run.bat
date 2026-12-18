@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".venv\Scripts\pythonw.exe" (
    echo 还没有安装运行环境，请先双击 setup.bat。
    pause
    exit /b 1
)

start "" ".venv\Scripts\pythonw.exe" "vault_web.py"
exit /b 0
