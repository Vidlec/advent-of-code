const inputFile = Bun.file("src/2026/09/input.txt")
console.time("elapsed")

type Coords = [number, number]
type Shape = "|" | "-" | "F" | "7" | "L" | "J"

import { writeHtml, type SolveStep } from "./visualize"

const inputRaw = await inputFile.text()
const grid = inputRaw
  .trim()
  .split("\n")
  .map((row) => row.split(""))

const original = grid.map((row) => [...row])

const directions: Coords[] = [
  [-1, 0], //* TOP    -> 1
  [0, 1], //* RIGHT  -> 2
  [1, 0], //* BOTTOM -> 4
  [0, -1], //* LEFT   -> 8
]

const shapeByMask: Readonly<Record<number, Shape>> = {
  [1 | 4]: "|", //* TOP + BOTTOM
  [2 | 8]: "-", //* RIGHT + LEFT
  [4 | 2]: "F", //* BOTTOM + RIGHT
  [4 | 8]: "7", //* BOTTOM + LEFT
  [1 | 2]: "L", //* TOP + RIGHT
  [1 | 8]: "J", //* TOP + LEFT
}

const openingsByShape: Record<string, number> = {
  "|": 1 | 4,
  "-": 2 | 8,
  F: 4 | 2,
  "7": 4 | 8,
  L: 1 | 2,
  J: 1 | 8,
}

const baseTime: Readonly<Record<string, number>> = {
  "|": 2,
  "-": 3,
  F: 5,
  "7": 7,
  L: 11,
  J: 13,
}

const applyDirection = ([row, col]: Coords, [dRow, dCol]: Coords): Coords => [
  row + dRow,
  col + dCol,
]

const opposite = ([row, col]: Coords): Coords => [-row, -col]

const directionBit = ([row, col]: Coords): number => {
  const index = directions.findIndex(([r, c]) => r === row && c === col)
  if (index === -1) throw new Error(`Not a direction: [${row}, ${col}]`)
  return 1 << index
}

const shapeFromDirection = ([from, to]: Coords[]): Shape => {
  const shape = shapeByMask[directionBit(from) | directionBit(to)]
  if (!shape) throw new Error(`No shape connects [${from}] and [${to}]`)
  return shape
}

const tileAt = ([row, col]: Coords): string | undefined => grid[row]?.[col]

const opensTowards = (tile: string | undefined, direction: Coords): boolean =>
  tile !== undefined && ((openingsByShape[tile] ?? 0) & directionBit(opposite(direction))) !== 0

type CanConnect = (coords: Coords, other: Coords) => boolean

const getConnections = (coords: Coords, canConnect: CanConnect): Coords[] | undefined => {
  const neighbour = (direction: Coords) => tileAt(applyDirection(coords, direction))

  const confirmed = directions.filter((direction) => opensTowards(neighbour(direction), direction))
  const possible = directions.filter(
    (direction) =>
      neighbour(direction) === "." && canConnect(coords, applyDirection(coords, direction))
  )

  if (confirmed.length >= 2) return confirmed.length === 2 ? confirmed : undefined

  const candidates = [...confirmed, ...possible]
  return candidates.length === 2 ? candidates : undefined
}

const solveCellAt =
  (canConnect: CanConnect, onSolved: (coords: Coords) => void) =>
  ([row, col]: Coords): boolean => {
    if (grid[row][col] !== ".") return false
    const connections = getConnections([row, col], canConnect)
    if (!connections) return false
    grid[row][col] = shapeFromDirection(connections)
    onSolved([row, col])
    return true
  }

const allCoords: Coords[] = grid.flatMap((line, row) => line.map((_, col): Coords => [row, col]))

const history: SolveStep[] = []
let pass = 0
let phase = 1

const record = ([row, col]: Coords) => history.push({ row, col, pass, phase })

const solveAll = (solve: (coords: Coords) => boolean): void => {
  pass++
  const changed = allCoords.map(solve).some(Boolean)
  if (changed) solveAll(solve)
}

const positionFactor = (rowIndex: number, colIndex: number) => 1 + rowIndex + 1000 * colIndex

const cost = (grid: string[][]) =>
  grid.reduce((accRows, row, rowIndex) => {
    return (
      accRows +
      row.reduce((accCols, cell, colIndex) => {
        return accCols + (baseTime[cell] ?? 0) * positionFactor(rowIndex, colIndex)
      }, 0)
    )
  }, 0)

//* ---------- Part 1 ----------

solveAll(solveCellAt(() => true, record))

console.log("Part 1:", cost(grid))

//* ---------- Part 2 ----------

const width = grid[0].length
const traceCount = grid.flat().filter((tile) => tile !== "#").length
const key = ([row, col]: Coords) => row * width + col

const parent = Int32Array.from({ length: grid.length * width }, (_, index) => index)
const size = new Int32Array(grid.length * width).fill(1)

const find = (index: number): number =>
  parent[index] === index ? index : (parent[index] = find(parent[index]))

const union = (a: number, b: number) => {
  const [rootA, rootB] = [find(a), find(b)]
  if (rootA === rootB) return
  const [big, small] = size[rootA] >= size[rootB] ? [rootA, rootB] : [rootB, rootA]
  parent[small] = big
  size[big] += size[small]
}

const link = (coords: Coords) =>
  directions
    .filter(
      (direction) =>
        ((openingsByShape[tileAt(coords) ?? ""] ?? 0) & directionBit(direction)) !== 0 &&
        opensTowards(tileAt(applyDirection(coords, direction)), direction)
    )
    .forEach((direction) => union(key(coords), key(applyDirection(coords, direction))))

const chainsAt = (coords: Coords) =>
  directions
    .filter((direction) => opensTowards(tileAt(applyDirection(coords, direction)), direction))
    .map((direction) => find(key(applyDirection(coords, direction))))

const closesSmallLoop = (coords: Coords, other: Coords) => {
  const mine = chainsAt(coords)
  const shared = chainsAt(other).find((root) => mine.includes(root))
  return shared !== undefined && size[shared] + 2 !== traceCount
}

phase = 2
allCoords.forEach(link)
solveAll(
  solveCellAt(
    (coords, other) => !closesSmallLoop(coords, other),
    (coords) => {
      link(coords)
      record(coords)
    }
  )
)

await writeHtml(grid, "src/2026/09/loop.html", { original, history })

const damagedLeft = grid.flat().filter((tile) => tile === ".").length
if (damagedLeft > 0) throw new Error(`${damagedLeft} tiles couldn't be deduced`)

console.log("Part 2:", cost(grid))

console.timeEnd("elapsed")
