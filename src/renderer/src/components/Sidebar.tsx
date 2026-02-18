import { useState } from 'react'
import type { ClientSummary } from '../types'

interface SidebarProps {
  years: number[]
  selectedYear: number
  clients: ClientSummary[]
  selectedClientId: string | null
  onSelectYear: (year: number) => void
  onSelectClient: (id: string) => void
  onNewClient: () => void
  onDeleteClient: (id: string) => void
  onSearch: (text: string, dateFrom: string, dateTo: string) => void
  searchResults: ClientSummary[] | null
  onClearSearch: () => void
  onBackup: () => void
  onRestore: () => void
}

export default function Sidebar({
  years,
  selectedYear,
  clients,
  selectedClientId,
  onSelectYear,
  onSelectClient,
  onNewClient,
  onDeleteClient,
  onSearch,
  searchResults,
  onClearSearch,
  onBackup,
  onRestore
}: SidebarProps): React.JSX.Element {
  const [searchText, setSearchText] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  const handleSearch = (): void => {
    if (searchText || dateFrom || dateTo) {
      onSearch(searchText, dateFrom, dateTo)
    }
  }

  const handleClearSearch = (): void => {
    setSearchText('')
    setDateFrom('')
    setDateTo('')
    onClearSearch()
  }

  const displayClients = searchResults ?? clients

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h1 className="app-title">Client Notebook</h1>
      </div>

      {/* Year Tabs */}
      <div className="year-tabs">
        {years.map((year) => (
          <button
            key={year}
            className={`year-tab ${year === selectedYear ? 'active' : ''}`}
            onClick={() => onSelectYear(year)}
          >
            {year}
          </button>
        ))}
      </div>

      {/* Search Toggle */}
      <button className="search-toggle" onClick={() => setShowSearch(!showSearch)}>
        {showSearch ? 'Hide Search' : 'Search Clients'}
      </button>

      {/* Search Panel */}
      {showSearch && (
        <div className="search-panel">
          <input
            type="text"
            placeholder="Search by name..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="search-input"
          />
          <div className="date-range">
            <label>
              From
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </label>
            <label>
              To
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </label>
          </div>
          <div className="search-actions">
            <button className="btn btn-primary btn-sm" onClick={handleSearch}>
              Search
            </button>
            {searchResults && (
              <button className="btn btn-secondary btn-sm" onClick={handleClearSearch}>
                Clear
              </button>
            )}
          </div>
          {searchResults && (
            <div className="search-status">
              Found {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      )}

      {/* New Client Button */}
      <button className="btn btn-primary new-client-btn" onClick={onNewClient}>
        + New Client
      </button>

      {/* Client List */}
      <div className="client-list">
        {displayClients.length === 0 ? (
          <div className="empty-list">
            {searchResults ? 'No results found' : 'No clients yet'}
          </div>
        ) : (
          displayClients.map((client) => (
            <div
              key={client.id}
              className={`client-item ${client.id === selectedClientId ? 'active' : ''}`}
              onClick={() => onSelectClient(client.id)}
            >
              <div className="client-name">{client.name}</div>
              <div className="client-date">
                {new Date(client.updatedAt).toLocaleDateString()}
              </div>
              <button
                className="delete-btn"
                title="Delete client"
                onClick={(e) => {
                  e.stopPropagation()
                  if (confirm(`Delete "${client.name}"?`)) {
                    onDeleteClient(client.id)
                  }
                }}
              >
                &times;
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Actions */}
      <div className="sidebar-footer">
        <button className="btn btn-secondary btn-sm" onClick={onBackup}>
          Backup
        </button>
        <button className="btn btn-secondary btn-sm" onClick={onRestore}>
          Restore
        </button>
      </div>
    </aside>
  )
}
