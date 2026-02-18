import { ipcMain, dialog, BrowserWindow } from 'electron'
import { join } from 'path'
import { writeFileSync } from 'fs'
import * as storage from './storage'

export function registerIpcHandlers(): void {
  ipcMain.handle('clients:get-years', () => {
    return storage.getYears()
  })

  ipcMain.handle('clients:get-list', (_event, year: number) => {
    return storage.getClients(year)
  })

  ipcMain.handle('clients:get-one', (_event, year: number, id: string) => {
    return storage.getClient(year, id)
  })

  ipcMain.handle('clients:save', (_event, client: storage.ClientPage) => {
    storage.saveClient(client)
  })

  ipcMain.handle('clients:delete', (_event, year: number, id: string) => {
    storage.deleteClient(year, id)
  })

  ipcMain.handle('clients:search', (_event, query: storage.SearchQuery) => {
    return storage.searchClients(query)
  })

  ipcMain.handle('export:pdf', async (_event, htmlContent: string, fileName?: string) => {
    const result = await dialog.showSaveDialog({
      title: 'Export as PDF',
      defaultPath: fileName || 'client-page.pdf',
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
    })

    if (result.canceled || !result.filePath) return false

    const printWindow = new BrowserWindow({
      width: 595,
      height: 842,
      show: false,
      webPreferences: { offscreen: true }
    })

    await printWindow.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`
    )

    // Wait for content and background image to render
    await new Promise((resolve) => setTimeout(resolve, 800))

    const pdfData = await printWindow.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 }
    })

    writeFileSync(result.filePath, pdfData)
    printWindow.close()
    return true
  })

  ipcMain.handle('backup:create', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select Backup Location',
      properties: ['openDirectory', 'createDirectory']
    })

    if (result.canceled || !result.filePaths[0]) return null

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const backupDir = join(result.filePaths[0], `client-notebook-backup-${timestamp}`)
    storage.createBackup(backupDir)
    return backupDir
  })

  ipcMain.handle('backup:restore', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select Backup Folder to Restore',
      properties: ['openDirectory']
    })

    if (result.canceled || !result.filePaths[0]) return false

    const confirmResult = await dialog.showMessageBox({
      type: 'warning',
      title: 'Restore Backup',
      message: 'This will replace all current data with the backup. Are you sure?',
      buttons: ['Cancel', 'Restore'],
      defaultId: 0
    })

    if (confirmResult.response !== 1) return false

    storage.restoreBackup(result.filePaths[0])
    return true
  })
}
