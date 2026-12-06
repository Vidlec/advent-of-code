const inputFile = Bun.file("src/2026/06/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()

const edges = inputRaw
  .trim()
  .split(/\r?\n/)
  .flatMap((line) => {
    const [from, targets] = line.split("-")
    return targets.split(",").flatMap(
      (to) =>
        [
          [from, to],
          [to, from],
        ] as const
    )
  })

const connections = edges.reduce(
  (map, [from, to]) => map.set(from, (map.get(from) ?? new Set<string>()).add(to)),
  new Map<string, Set<string>>()
)

const degrees = (id: string) => connections.get(id)?.size ?? 0
const neighbors = (id: string) => [...(connections.get(id) ?? [])]

const corner = [...connections.keys()].find((id) => degrees(id) === 2)!

const walkBorder = (row: string[]): string[] => {
  const current = row.at(-1)!
  if (row.length > 1 && degrees(current) === 2) return row

  const next = neighbors(current).find((n) => degrees(n) < 4 && !row.includes(n))!
  return walkBorder([...row, next])
}

const toGrid = (rows: string[][], placed: Set<string>): string[][] => {
  const next = rows.at(-1)!.map((id) => neighbors(id).find((n) => !placed.has(n)))

  return next.every((id) => id !== undefined)
    ? toGrid([...rows, next], new Set([...placed, ...next]))
    : rows
}

const border = walkBorder([corner])
const grid = toGrid([border], new Set(border))
const centerIndex = (border.length - 1) / 2
const center = grid[centerIndex][centerIndex]

console.log("Part 1: ", center)

type Coords = readonly [row: number, col: number]

const knownCoords = new Map<string, Coords>([
  ["1", [47, 30]],
  ["2", [29, 59]],
  ["3", [56, 35]],
])

const coordsById = new Map(
  grid.flatMap((cells, row) => cells.map((id, col) => [id, [row, col] as Coords]))
)

knownCoords.forEach(([ax, ay], key) => {
  const [bx, by] = coordsById.get(key)!
  console.log(key, [ax - bx, ay - by])
})

const normalizeCoords = ([row, col]: Coords, [offsetRow, offsetCol]: Coords): Coords => [
  offsetRow + row,
  offsetCol + col,
]

const puzzleCoordsById = new Map(
  grid.flatMap((cells, row) => cells.map((id, col) => [id, normalizeCoords([row, col], [20, 26])]))
)

console.log(`Part 2: ${puzzleCoordsById.get("2026")}`)

console.timeEnd("elapsed")
