const { app, BrowserWindow } = require('electron');
const path = require('path');
const http = require('http');

let mainWindow;

function waitForServer(url, cb, retries = 30) {
  http.get(url, (res) => {
    cb();
  }).on('error', () => {
    if (retries > 0) {
      setTimeout(() => waitForServer(url, cb, retries - 1), 500);
    } else {
      cb(); // Load anyway after max retries
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    title: "SPC Tally Insights",
    autoHideMenuBar: true,
    show: false, // Don't show until ready
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Start the Express server in the background (no terminal, no browser)
  require('./server.js');

  // Wait for server to be ready before loading (polls every 500ms, up to 15s)
  waitForServer('http://localhost:3001/api/status', () => {
    mainWindow.loadURL('http://localhost:3001');
    mainWindow.show();
  });

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

// Ignore certificate errors for local Tally connections
app.commandLine.appendSwitch('ignore-certificate-errors');

app.whenReady().then(createWindow);

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', function () {
  if (mainWindow === null) createWindow();
});
