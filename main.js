const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

app.on('ready', () => {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // allow renderer to use Node APIs
    }
  });

  mainWindow.loadFile('index.html');

  // ---------------- Menu Template ----------------
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Export CSV',
          click: () => {
            // Show Save Dialog
            const file = dialog.showSaveDialogSync(mainWindow, {
              title: 'Export Inventory',
              defaultPath: 'inventory.csv',
              filters: [{ name: 'CSV Files', extensions: ['csv'] }]
            });

            if (file) {
              // Ask renderer process to export CSV
              mainWindow.webContents.send('export-csv', file);
            }
          }
        },
        { role: 'quit' }
      ]
    },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'toggledevtools' }] },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'close' }] },
    { label: 'Help', submenu: [] }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
});
