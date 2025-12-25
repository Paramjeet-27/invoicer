const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let pythonProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load Next.js (dev) or build (prod)
  const startUrl = process.env.ELECTRON_START_URL || 'http://localhost:3000';
  mainWindow.loadURL(startUrl);

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

// Start Python Sidecar
function startPython() {
  console.log('Starting Python Sidecar...');
  // TODO: Point to the correct python executable (venv or bundled)
  // pythonProcess = spawn('python', ['../python_sidecar/main.py']);
  
  // pythonProcess.stdout.on('data', (data) => {
  //   console.log(`Python: ${data}`);
  // });
}

app.on('ready', () => {
    startPython();
    createWindow();
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') {
    if (pythonProcess) pythonProcess.kill();
    app.quit();
  }
});

app.on('activate', function () {
  if (mainWindow === null) {
    createWindow();
  }
});
