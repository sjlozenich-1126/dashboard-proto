export type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export type Task = {
  id: string
  title: string
  status: 'todo' | 'in-progress' | 'done'
  priority: 'low' | 'med' | 'high'
}

export type DriveItem = {
  id: string
  name: string
  type: 'folder' | 'doc' | 'sheet' | 'image'
  modified: string
  size?: string
}
