@echo off
setlocal enabledelayedexpansion
title Creando Instalador de Escritorio - Y.G Facturacion
echo ========================================================
echo   GENERANDO INSTALADOR .EXE PARA Y.G FACTURACION
echo ========================================================
echo.

echo 1. Instalando dependencias necesarias (Node/Vite/Electron)...
call npm install --include=dev
if %errorlevel% neq 0 (
  echo Error en la instalacion de dependencias. Intentando de nuevo con permisos...
  call npm install
)

echo.
echo 2. Limpiando compilaciones anteriores...
if exist "dist-electron" rmdir /s /q "dist-electron"
if exist "dist" rmdir /s /q "dist"

echo.
echo 3. Generando iconos oficiales de la aplicacion (Y:G)...
call node scripts/make-icons.cjs
if %errorlevel% neq 0 (
  echo ERROR al generar iconos.
  pause
  exit /b %errorlevel%
)

echo.
echo 4. Compilando aplicacion y empaquetando instalador .exe...
call npm run desktop:build
if %errorlevel% neq 0 (
  echo ERROR al crear el instalador .exe. Revisa los mensajes anteriores.
  pause
  exit /b %errorlevel%
)

echo.
if exist "dist-electron\YG_Facturacion_Setup.exe" (
  echo ========================================================
  echo   INSTALADOR CREADO CON TOTAL EXITO!
  echo   El archivo instalador (.exe) esta en la carpeta:
  echo   %cd%\dist-electron\YG_Facturacion_Setup.exe
  echo ========================================================
  explorer /select,"dist-electron\YG_Facturacion_Setup.exe"
) else (
  echo ========================================================
  echo   ATENCION: Revisa los mensajes arriba para ver detalles.
  echo ========================================================
)
pause
