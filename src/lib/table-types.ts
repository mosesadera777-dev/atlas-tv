export interface Standing {
  place: number;
  team: string;
  played: number;
  difference: number;
  points: number;
}
export interface Result {
  at: string;
  home: string;
  away: string;
  score: [number, number];
}
export interface TableData {
  rows: Standing[];
  results: Result[];
}
