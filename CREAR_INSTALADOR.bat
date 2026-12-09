@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title Generador del Instalador Windows - Y.G Facturacion
color 0A
cls
echo =========================================================
echo    CREANDO INSTALADOR DE WINDOWS (Y.G FACTURACION)
echo =========================================================
echo.

if not exist "node_modules\vite" (
    echo [Paso 1 de 3] Instalando dependencias...
    call npm install --no-audit --fund=false
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo ERROR en npm install.
        pause
        exit /b %ERRORLEVEL%
    )
) else (
    echo [Paso 1 de 3] Dependencias ya instaladas. Saltando...
)

echo.
echo [Paso 2 de 4] Limpiando compilaciones anteriores...
if exist "dist-electron" rmdir /s /q "dist-electron"
if exist "dist" rmdir /s /q "dist"

echo.
echo [Paso 3 de 4] Preparando iconos oficiales...
call node scripts/make-icons.cjs
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR al generar iconos.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo [Paso 4 de 4] Compilando y creando YG_Facturacion_Setup.exe...
call npm run desktop:build
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR al empaquetar con electron-builder.
    pause
    exit /b %ERRORLEVEL%
)

echo.
if exist "dist-electron\YG_Facturacion_Setup.exe" (
    for %%A in ("dist-electron\YG_Facturacion_Setup.exe") do set "SIZE=%%~zA"
    if !SIZE! LSS 10000000 (
        echo =========================================================
        echo    ERROR: EL INSTALADOR ESTA INCOMPLETO O DANADO
        echo =========================================================
        echo Tamano detectado: !SIZE! bytes. Vuelve a ejecutar este archivo.
        pause
        exit /b 1
    )
    echo =========================================================
    echo    EXITO: INSTALADOR CREADO CORRECTAMENTE
    echo =========================================================
    echo.
    echo Archivo listo para copiar a tu USB ^(!SIZE! bytes^):
    echo   %cd%\dist-electron\YG_Facturacion_Setup.exe
    echo.
    echo IMPORTANTE: Cuando lo copies a una memoria USB, espera a que
    echo termine al 100%% y usa "Expulsar USB de forma segura".
    echo.
    explorer /select,"dist-electron\YG_Facturacion_Setup.exe"
) else (
    echo =========================================================
    echo    ATENCION: No se encontro YG_Facturacion_Setup.exe
    echo =========================================================
)
pause
