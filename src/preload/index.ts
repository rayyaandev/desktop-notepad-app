import { contextBridge, ipcRenderer } from 'electron'

const api = {
  getYears: (): Promise<number[]> => ipcRenderer.invoke('clients:get-years'),

  getClients: (year: number) => ipcRenderer.invoke('clients:get-list', year),

  getClient: (year: number, id: string) => ipcRenderer.invoke('clients:get-one', year, id),

  saveClient: (client: unknown) => ipcRenderer.invoke('clients:save', client),

  deleteClient: (year: number, id: string) => ipcRenderer.invoke('clients:delete', year, id),

  searchClients: (query: unknown) => ipcRenderer.invoke('clients:search', query),

  exportPDF: (htmlContent: string, fileName?: string): Promise<boolean> =>
    ipcRenderer.invoke('export:pdf', htmlContent, fileName),

  createBackup: (): Promise<string | null> => ipcRenderer.invoke('backup:create'),

  restoreBackup: (): Promise<boolean> => ipcRenderer.invoke('backup:restore'),

  minimizeWindow: (): void => ipcRenderer.send('window:minimize')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.api = api
}
