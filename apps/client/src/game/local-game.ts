import { categories } from '../data/categories'
export type LocalPlayer = { id: string; name: string; score: number }
export type LocalMessage = { from: string; to?: string; text: string }
export type LocalGame = { players: LocalPlayer[]; categoryId: string; spyCount: number; discussionDurationSeconds: number; discussionEndsAt: number | null; word: string; spyIds: string[]; revealIndex: number; suspects: string[]; messages: LocalMessage[]; votes: Record<string, string>; result?: { caught: string[]; counts: Record<string, number> } }
const KEY = 'hush_local_game'
export const readGame = (): LocalGame | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') as LocalGame | null } catch { return null } }
export const writeGame = (game: LocalGame) => localStorage.setItem(KEY, JSON.stringify(game))
export const startLocalGame = (players: LocalPlayer[], categoryId: string, spyCount: number, discussionDurationSeconds = 60) => {
  const category = categories.find(item => item.id === categoryId) || categories[0]
  const shuffled = [...players].sort(() => Math.random() - .5)
  const game: LocalGame = { players, categoryId, spyCount: Math.min(spyCount, Math.max(1, Math.floor(players.length / 3))), discussionDurationSeconds, discussionEndsAt: null, word: category.words[Math.floor(Math.random() * category.words.length)], spyIds: shuffled.slice(0, Math.min(spyCount, Math.max(1, Math.floor(players.length / 3)))).map(player => player.id), revealIndex: 0, suspects: [], messages: [], votes: {} }
  writeGame(game)
  return game
}
