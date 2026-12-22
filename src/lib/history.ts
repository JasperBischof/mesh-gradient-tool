/**
 * Undo/Redo über Schnappschüsse. Änderungen passieren direkt am Zustand;
 * `commit` am Ende einer Interaktion macht daraus genau einen Schritt.
 */
export class History<T> {
  private past: string[] = []
  private future: string[] = []
  private current: string

  constructor(initial: T, private readonly limit = 100) {
    this.current = JSON.stringify(initial)
  }

  get canUndo() {
    return this.past.length > 0
  }

  get canRedo() {
    return this.future.length > 0
  }

  commit(state: T): boolean {
    const next = JSON.stringify(state)
    if (next === this.current) return false
    this.past.push(this.current)
    if (this.past.length > this.limit) this.past.shift()
    this.current = next
    this.future = []
    return true
  }

  undo(): T | null {
    return this.step(this.past, this.future)
  }

  redo(): T | null {
    return this.step(this.future, this.past)
  }

  private step(from: string[], to: string[]): T | null {
    const next = from.pop()
    if (next === undefined) return null
    to.push(this.current)
    this.current = next
    return JSON.parse(next) as T
  }
}
