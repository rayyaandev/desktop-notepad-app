import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync, cpSync } from 'fs'

export interface ClientPage {
  id: string
  year: number
  createdAt: string
  updatedAt: string
  fields: Record<string, unknown>
  items?: Array<Record<string, string>>
  drawing: string
}

export interface ClientSummary {
  id: string
  year: number
  name: string
  createdAt: string
  updatedAt: string
}

export interface SearchQuery {
  text?: string
  dateFrom?: string
  dateTo?: string
}

function getDataDir(): string {
  const dir = join(app.getPath('userData'), 'client-notebook-data')
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  return dir
}

function getYearDir(year: number): string {
  const dir = join(getDataDir(), String(year))
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  return dir
}

export function getYears(): number[] {
  const dataDir = getDataDir()
  const entries = readdirSync(dataDir, { withFileTypes: true })
  const years = entries
    .filter((e) => e.isDirectory() && /^\d{4}$/.test(e.name))
    .map((e) => parseInt(e.name))
    .sort((a, b) => b - a)

  const currentYear = new Date().getFullYear()
  if (!years.includes(currentYear)) {
    years.unshift(currentYear)
  }
  return years
}

export function getClients(year: number): ClientSummary[] {
  const yearDir = getYearDir(year)
  const files = readdirSync(yearDir).filter((f) => f.endsWith('.json'))

  return files
    .map((file) => {
      try {
        const data = JSON.parse(readFileSync(join(yearDir, file), 'utf-8')) as ClientPage
        return {
          id: data.id,
          year: data.year,
          name: data.fields.name || 'Unnamed Client',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt
        }
      } catch {
        return null
      }
    })
    .filter((c): c is ClientSummary => c !== null)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function getClient(year: number, id: string): ClientPage | null {
  const filePath = join(getYearDir(year), `${id}.json`)
  if (!existsSync(filePath)) return null
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8')) as ClientPage
  } catch {
    return null
  }
}

export function saveClient(client: ClientPage): void {
  const yearDir = getYearDir(client.year)
  client.updatedAt = new Date().toISOString()
  writeFileSync(join(yearDir, `${client.id}.json`), JSON.stringify(client, null, 2), 'utf-8')
}

export function deleteClient(year: number, id: string): void {
  const filePath = join(getYearDir(year), `${id}.json`)
  if (existsSync(filePath)) {
    unlinkSync(filePath)
  }
}

export function searchClients(query: SearchQuery): ClientSummary[] {
  const years = getYears()
  const results: ClientSummary[] = []

  for (const year of years) {
    const clients = getClients(year)
    for (const client of clients) {
      let matches = true

      if (query.text) {
        const searchText = query.text.toLowerCase()
        if (!client.name.toLowerCase().includes(searchText)) {
          matches = false
        }
      }

      if (query.dateFrom) {
        const clientDate = client.updatedAt.split('T')[0]
        if (clientDate < query.dateFrom) matches = false
      }

      if (query.dateTo) {
        const clientDate = client.updatedAt.split('T')[0]
        if (clientDate > query.dateTo) matches = false
      }

      if (matches) results.push(client)
    }
  }

  return results.sort((a, b) => a.name.localeCompare(b.name))
}

export function createBackup(destPath: string): void {
  const dataDir = getDataDir()
  cpSync(dataDir, destPath, { recursive: true })
}

export function restoreBackup(srcPath: string): void {
  const dataDir = getDataDir()
  cpSync(srcPath, dataDir, { recursive: true, force: true })
}

export function getDataPath(): string {
  return getDataDir()
}
