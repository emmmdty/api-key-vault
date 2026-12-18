@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

set "PYCMD=python"
where py >nul 2>nul
if not errorlevel 1 set "PYCMD=py -3"

echo.
echo [1/3] 正在创建虚拟环境 .venv ...
%PYCMD% -m venv .venv
if errorlevel 1 goto :fail

echo [2/3] 正在安装依赖（cryptography / pywebview）...
".venv\Scripts\python.exe" -m pip install --upgrade pip
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 goto :fail

echo [3/3] 正在运行自检 ...
".venv\Scripts\python.exe" vault_core.py
if errorlevel 1 goto :fail

echo.
echo 安装完成！以后双击 run.bat 可从源码启动。
echo 要生成单文件 EXE，请双击 build_exe.bat。
echo.
pause
exit /b 0

:fail
echo.
echo 安装失败，请检查上面的错误信息。
echo 如果提示找不到 Python，请先安装 Python 3.10 或更高版本（安装时勾选 Add to PATH）。
echo.
pause
exit /b 1
