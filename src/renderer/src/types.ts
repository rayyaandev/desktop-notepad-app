export interface ClientPage {
  id: string
  year: number
  createdAt: string
  updatedAt: string
  fields: ClientFields
  items: GoodsItem[]
  drawing: string
}

export interface GoodsItem {
  description: string
  dimensions: string
  quantity: string
  value: string
}

export interface ClientFields {
  date: string
  name: string
  profession: string
  taxId: string
  taxOffice: string
  city: string
  address: string
  floor: string
  telephone: string
  mobile: string
  email: string
  totalValue: string
  deposit: string
  balance: string
  paymentMethod: string
  receipt: boolean
  invoice: boolean
  deliveryTime: string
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

export const EMPTY_ITEM: GoodsItem = {
  description: '',
  dimensions: '',
  quantity: '',
  value: ''
}

export const EMPTY_FIELDS: ClientFields = {
  date: (() => {
    const d = new Date()
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    return `${dd}${mm}${d.getFullYear()}`
  })(),
  name: '',
  profession: '',
  taxId: '',
  taxOffice: '',
  city: '',
  address: '',
  floor: '',
  telephone: '',
  mobile: '',
  email: '',
  totalValue: '',
  deposit: '',
  balance: '',
  paymentMethod: '',
  receipt: false,
  invoice: false,
  deliveryTime: ''
}
