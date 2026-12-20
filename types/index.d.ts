export type Effort = string | null

declare module 'claude-code' {
  interface PluginState {
    'terminal-color': { effort: Effort; rosa: number }
  }
}
