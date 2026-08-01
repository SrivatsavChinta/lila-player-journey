export interface MatchEvent {
  timestamp: string
  event: string
  x: number
  y: number
  z: number
}

export interface MatchPlayer {
  userId: string
  type: 'human' | 'bot'
  events: MatchEvent[]
}

export interface MatchData {
  matchId: string
  map: string
  players: MatchPlayer[]
}
