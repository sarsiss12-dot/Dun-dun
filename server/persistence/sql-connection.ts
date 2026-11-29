export type SqlValue = string | number | null
export type SqlRow = Record<string, unknown>

// Implementations execute the operation on one transaction and acknowledge it only after commit.
export interface SqlConnection {
  readonly worldOrder: 'rowid' | 'ordinal'
  get(query: string, ...args: SqlValue[]): Promise<SqlRow | undefined>
  all(query: string, ...args: SqlValue[]): Promise<SqlRow[]>
  run(query: string, ...args: SqlValue[]): Promise<{ changes: number }>
}
