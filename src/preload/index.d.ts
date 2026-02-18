import type { ClientPage, ClientSummary, SearchQuery } from '../renderer/src/types'

interface ClientNotebookAPI {
  getYears(): Promise<number[]>
  getClients(year: number): Promise<ClientSummary[]>
  getClient(year: number, id: string): Promise<ClientPage | null>
  saveClient(client: ClientPage): Promise<void>
  deleteClient(year: number, id: string): Promise<void>
  searchClients(query: SearchQuery): Promise<ClientSummary[]>
  exportPDF(htmlContent: string, fileName?: string): Promise<boolean>
  createBackup(): Promise<string | null>
  restoreBackup(): Promise<boolean>
  minimizeWindow(): void
}

declare global {
  interface Window {
    api: ClientNotebookAPI
  }
}
