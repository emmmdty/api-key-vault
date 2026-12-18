@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo 还没有安装运行环境，请先双击 setup.bat。
    if /i not "%CI%"=="true" pause
    exit /b 1
)

echo.
echo [1/3] 安装构建工具...
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements-dev.txt
if errorlevel 1 goto :fail

set "APP_VERSION="
for /f "tokens=2 delims== " %%v in ('findstr /b /c:"APP_VERSION = " "%~dp0vault_core.py"') do set "APP_VERSION=%%v"
if not defined APP_VERSION (
    echo 无法从 vault_core.py 读取版本号。
    goto :fail
)
set APP_VERSION=%APP_VERSION:"=%
if not defined APP_VERSION (
    echo 无法从 vault_core.py 读取版本号。
    goto :fail
)

echo.
echo [2/3] 正在打包单文件 EXE（版本 %APP_VERSION%）...
if not exist "build" mkdir "build"
if not exist "dist" mkdir "dist"
if exist "dist\APIKeyVault.exe" del /q "dist\APIKeyVault.exe"
if exist "dist\APIKeyVault-%APP_VERSION%.exe" del /q "dist\APIKeyVault-%APP_VERSION%.exe"
".venv\Scripts\python.exe" -m PyInstaller --noconfirm --clean --onefile --windowed --name APIKeyVault --icon "%~dp0assets\app.ico" --version-file "%~dp0version_info.txt" --add-data "%~dp0webui;webui" --add-data "%~dp0assets\app.ico;assets" --distpath "%~dp0dist" --workpath "%~dp0build" --specpath "%~dp0build" "%~dp0vault_web.py"
if errorlevel 1 goto :fail

echo.
echo [3/3] 生成带版本号的安装包...
copy /y "dist\APIKeyVault.exe" "dist\APIKeyVault-%APP_VERSION%.exe" >nul
if errorlevel 1 goto :fail

echo.
echo 构建完成：
echo   本地启动：dist\APIKeyVault.exe
echo   版本安装包：dist\APIKeyVault-%APP_VERSION%.exe
echo 分享或发布时使用带版本号的安装包即可。
echo.
if /i not "%CI%"=="true" pause
exit /b 0

:fail
echo.
echo 构建失败，请检查上面的错误信息。
echo.
if /i not "%CI%"=="true" pause
exit /b 1
