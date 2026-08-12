import type { DriveItem, Task } from '../types'

export const MOCK_DRIVE: DriveItem[] = [
  { id: '1', name: 'Product Specs', type: 'folder', modified: '2 hours ago' },
  { id: '2', name: 'Q3 Roadmap.docx', type: 'doc', modified: 'Yesterday', size: '24 KB' },
  { id: '3', name: 'User Research.xlsx', type: 'sheet', modified: '3 days ago', size: '156 KB' },
  { id: '4', name: 'Architecture Diagram.png', type: 'image', modified: '1 week ago', size: '1.2 MB' },
  { id: '5', name: 'Meeting Notes', type: 'folder', modified: '2 weeks ago' },
  { id: '6', name: 'API Contracts.md', type: 'doc', modified: 'Mar 12', size: '8 KB' },
]

export const MOCK_TASKS: Task[] = [
  { id: 't1', title: 'Define agent tool schema', status: 'done', priority: 'high' },
  { id: 't2', title: 'Google Drive OAuth flow', status: 'in-progress', priority: 'high' },
  { id: 't3', title: 'Realtime collaboration layer', status: 'in-progress', priority: 'med' },
  { id: 't4', title: 'Kanban ↔ AI sync', status: 'todo', priority: 'med' },
  { id: 't5', title: 'Dashboard metrics API', status: 'todo', priority: 'low' },
  { id: 't6', title: 'Multi-device presence', status: 'todo', priority: 'high' },
]

export const CHART_DATA = [
  { name: 'Mon', tasks: 4, commits: 12 },
  { name: 'Tue', tasks: 7, commits: 18 },
  { name: 'Wed', tasks: 5, commits: 9 },
  { name: 'Thu', tasks: 9, commits: 22 },
  { name: 'Fri', tasks: 6, commits: 15 },
  { name: 'Sat', tasks: 2, commits: 4 },
  { name: 'Sun', tasks: 1, commits: 2 },
]
