# Compatibilidad con Windows 7 (Y.G Facturación)

Este sistema de facturación y POS está optimizado para ser 100% compatible con computadoras y terminales que ejecutan **Windows 7** u otras versiones heredadas (como Windows 8/8.1), las cuales son muy comunes en cajas registradoras y puntos de venta físicos (POS).

---

## 🚀 1. Optimización del Motor Web (Vite & CSS)
El sistema utiliza modernas herramientas (como Tailwind CSSv4 y React) que usualmente dependen de los navegadores más recientes. Para garantizar que funcione sin pantallas en blanco ni fallas visuales en Windows 7, hemos adaptado la configuración interna de compilación del proyecto:

1. **Target de Compilación (`chrome80` / `es2020`):** Se ha configurado Vite para compilar el código JavaScript a un estándar retro-compatible con Chrome 80+ y Firefox 80+. Esto asegura soporte total para `Optional Chaining (?.`, `Nullish Coalescing (??)`, y otras sintaxis nativas en los navegadores de Windows 7.
2. **Transpilación Automática de CSS moderno:** El motor de compilación ahora transpila de forma inteligente colores modernos (como espacios de color `oklch()`) y sintaxis relativas directamente a formatos tradicionales compatibles con navegadores antiguos.

---

## 🌐 2. Uso en el Navegador Web (Recomendado)
Para utilizar la versión web del sistema sobre Windows 7, asegúrese de usar uno de los siguientes navegadores web (en sus últimas versiones de soporte para este sistema operativo):

*   **Google Chrome 109:** Fue la última versión de Chrome compatible con Windows 7 (Versión exacta recomendada: `109.0.5414.120`).
*   **Mozilla Firefox 115 ESR (Extended Support Release):** Es la versión con mantenimiento de seguridad extendido más moderna que soporta Windows 7 (Soporte activo hasta finales de 2024). **Esta es la opción web más recomendada.**
*   **Opera 95:** Última versión compatible con Windows 7.

---

## 🖥️ 3. Aplicación de Escritorio (Electron para Windows 7)
Dado que **Electron v23+** (y Chromium v110+) retiró oficialmente el soporte para Windows 7/8/8.1, la versión por defecto de su proyecto (`Electron v34`) dará error al iniciar en una PC con este sistema operativo (fallo común de `KERNEL32.dll` o `SetThreadInformation`).

Para compilar y empaquetar una aplicación nativa `.exe` que se ejecute perfectamente en Windows 7, simplemente siga estos pasos especiales de instalación:

### Pasos de Configuración:

1. **Degradar la versión de Electron a la v22 (Última versión compatible con Win 7):**
   Abra la terminal en el directorio del proyecto y ejecute:
   ```bash
   npm install electron@22.3.27 --save-dev
   ```
   *(Esto reemplaza de forma segura el módulo de Electron actual con el último compatible de la rama v22).*

2. **Ejecutar el sistema en Entorno de Desarrollo en Windows 7:**
   ```bash
   npm run desktop:dev
   ```

3. **Compilar el instalador `.exe` (NSIS) para Windows 7:**
   ```bash
   npm run desktop:build
   ```

Este instalador NSIS `.exe` se empaquetará de forma independiente con un motor Chromium v108/110 adaptado, haciendo que su software corra con total fluidez en el punto de venta de sus clientes en Windows 7.
