import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Task } from '../../domain/task/task'

export const DATABASE_NAME = 'agenda-kambam'
export const DATABASE_VERSION = 2
export const TASKS_STORE = 'tasks'

interface AgendaDatabase extends DBSchema {
  tasks: {
    key: string
    value: Task
    indexes: {
      'by-date': string
      'by-date-time': [string, string]
    }
  }
}

let databasePromise: Promise<IDBPDatabase<AgendaDatabase>> | undefined

export function openTaskDatabase(): Promise<IDBPDatabase<AgendaDatabase>> {
  if (!databasePromise) {
    databasePromise = openDB<AgendaDatabase>(DATABASE_NAME, DATABASE_VERSION, {
      upgrade(database, oldVersion, _newVersion, transaction) {
        if (oldVersion < 1) {
          const store = database.createObjectStore(TASKS_STORE, { keyPath: 'id' })
          store.createIndex('by-date', 'date')
          store.createIndex('by-date-time', ['date', 'time'])
        }

        if (oldVersion < 2 && database.objectStoreNames.contains(TASKS_STORE)) {
          const store = transaction.objectStore(TASKS_STORE)
          if (!store.indexNames.contains('by-date-time')) {
            store.createIndex('by-date-time', ['date', 'time'])
          }
          void store.getAll().then((tasks) => {
            for (const storedTask of tasks) {
              const legacyTask = storedTask as Omit<Task, 'status'> & { status: string }
              if (legacyTask.status === 'IN_PROGRESS') {
                store.put({ ...legacyTask, status: 'TODO' } as Task)
              }
            }
          })
        }
      },
    }).catch((error: unknown) => {
      databasePromise = undefined
      throw error
    })
  }

  return databasePromise
}

export async function closeTaskDatabase(): Promise<void> {
  if (!databasePromise) return

  const database = await databasePromise
  database.close()
  databasePromise = undefined
}
