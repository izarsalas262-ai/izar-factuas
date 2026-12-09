const { app, BrowserWindow, session } = require('electron');
const path = require('path');

function createWindow() {
  const iconPath = process.platform === 'win32'
    ? path.join(__dirname, 'icon.ico')
    : path.join(__dirname, 'icon.png');

  const win = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    title: 'Y.G Facturación',
    icon: iconPath,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      partition: 'persist:yg-facturacion-data',
      enableRemoteModule: false,
    }
  });

  // Quitar el menú superior para que parezca un programa profesional
  win.setMenuBarVisibility(false);

  // Cargar el archivo index.html generado por Vite
  win.loadFile(path.join(__dirname, '../dist/index.html'));

  // Abrir en pantalla completa si se desea
  win.maximize();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
