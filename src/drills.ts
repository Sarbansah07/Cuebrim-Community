import type { Topic } from '../desktop/journal'

export interface Drill {
  id: Topic
  label: string
  title: string
  task: string
  sample: string
  cases: [string, string][]
}

export const drills: Drill[] = [
  {
    id: 'bounds', label: 'Binary search', title: 'First available slot',
    task: 'Given sorted start times and an arrival time, return the first index with a start time at or after arrival. Return the array length if there is no match. Aim for logarithmic time.',
    sample: 'slots = [8, 10, 10, 14]   arrival = 10   →   1',
    cases: [
      ['slots = []   arrival = 3', '0 — the empty array has length zero.'],
      ['slots = [4, 4, 4]   arrival = 4', '0 — continue searching left after equality.'],
      ['slots = [8, 10, 14]   arrival = 9', '1 — the next slot starts at 10. Returning 3 would mean no slot is available.'],
      ['slots = [1, 5, 7]   arrival = 9', '3 — allow the search to reach the end.']
    ]
  },
  {
    id: 'windows', label: 'Sliding window', title: 'Shortest qualifying window',
    task: 'Find the minimum length of a contiguous slice of positive integers with a sum at least the target. Return 0 if none qualifies. Can you do it in one pass?',
    sample: 'values = [2, 3, 1, 2, 4, 3]   target = 7   →   2',
    cases: [
      ['values = [7]   target = 7', '1 — equality counts.'],
      ['values = [1, 1, 1]   target = 5', '0 — no window qualifies.'],
      ['values = [2, 2, 2, 6]   target = 6', '1 — shrink repeatedly, even after finding a valid window.']
    ]
  },
  {
    id: 'routes', label: 'Graph traversal', title: 'Fewest train rides',
    task: 'Each pair represents a one-way train ride. Find the fewest rides from A to D, or return −1 if D is unreachable. Assume identical travel times.',
    sample: 'A→B, B→C, A→C, C→D   →   2',
    cases: [
      ['A→B, B→A, C→D', '−1 — mark visited stations so a cycle cannot trap the search.'],
      ['D→A, B→D, A→B', '2 — direction matters.'],
      ['A→B, A→B, B→C, C→D, A→D', '1 — the direct route wins despite duplicate edges.']
    ]
  }
]
