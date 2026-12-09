# Guía de Instalación Manual con CMD - Y.G Facturación

Esta guía te explica detalladamente cómo instalar y generar el instalador de escritorio de **Y.G Facturación** usando la consola de comandos de Windows (**CMD**).

---

## Requisito Previo: Node.js
Si aún no tienes Node.js en tu computadora:
1. Descárgalo gratuitamente en [https://nodejs.org/](https://nodejs.org/) (versión **LTS** recomendada).
2. Ejecuta el archivo descargado e instálalo con las opciones predeterminadas (*Next > Next > Install*).

---

## Paso 1: Abrir la consola CMD en la carpeta del sistema
1. Extrae los archivos del proyecto en una carpeta (por ejemplo en tu Escritorio o en `C:\YG-Facturacion`).
2. Abre la carpeta en el Explorador de Archivos de Windows.
3. Haz un clic en la **barra de direcciones** superior (donde aparece la ruta de la carpeta), escribe `cmd` y presiona **Enter**.
   *Se abrirá automáticamente la ventana de comandos CMD ubicada en tu carpeta.*

---

## Paso 2: Instalar las dependencias
En la ventana de CMD escribe:
```cmd
npm install
```
Espera a que finalice la descarga de componentes necesarios.

---

## Paso 3: Generar el instalador ejecutable de Windows (.EXE)
En la misma consola de CMD, escribe el siguiente comando:
```cmd
npm run desktop:build
```
Este comando:
1. Compila los archivos del sistema optimizados para escritorio.
2. Empaqueta el instalador con el icono de la empresa y el asistente clásico de 5 pasos con licencia.

---

## Paso 4: Obtener tu instalador
Al terminar, encontrarás tu archivo instalador en:
```text
dist-electron\YG_Facturacion_Setup.exe
```

---

## Paso 5: Instalar en cualquier computadora
1. Puedes hacer doble clic en `YG_Facturacion_Setup.exe` directamente.
2. O puedes copiar este archivo a una **memoria USB** y llevarlo a cualquier otra computadora con Windows (no necesitas volver a compilar).
3. Se abrirá el asistente de instalación idéntico al tradicional:
   - **Pantalla 1**: Bienvenida (*Next*).
   - **Pantalla 2**: Acuerdo de Licencia (*Acepto los términos... > Next*).
   - **Pantalla 3**: Selección de carpeta de instalación (*Next*).
   - **Pantalla 4**: Confirmación e instalación (*Install*).
   - **Pantalla 5**: Finalización con opción de ejecutar de inmediato (*Finish*).

---

## Modo alternativo: Ejecutar en modo servidor local
Si solo deseas encender el sistema en la computadora para usarlo en red o navegador local sin instalar:
```cmd
npm run dev
```
Y accede desde cualquier navegador a `http://localhost:3000`.
