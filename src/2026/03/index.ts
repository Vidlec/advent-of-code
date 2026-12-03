const inputFile = Bun.file("src/2026/03/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()
const grid = inputRaw
  .trimEnd()
  .split("\n")
  .map((row) => row.split(""))

type Point = readonly [row: number, column: number]
type Square = readonly [Point, Point, Point, Point]

const pointKey = ([row, column]: Point) => `${row},${column}`

const trees: Point[] = grid.flatMap((row, rowIndex) =>
  row.flatMap((cell, columnIndex) => (cell === "#" ? [[rowIndex, columnIndex] as const] : []))
)

const treesSet = new Set(trees.map(pointKey))

const pairs = (trees: readonly Point[]): [Point, Point][] =>
  trees.flatMap((tree, treeIndex) =>
    trees.slice(treeIndex + 1).map((nextTree): [Point, Point] => [tree, nextTree])
  )

const squaresFromEdge = (
  [firstRow, firstColumn]: Point,
  [secondRow, secondColumn]: Point
): Square[] =>
  [1, -1].map((side): Square => {
    const rowOffset = -(secondColumn - firstColumn) * side
    const columnOffset = (secondRow - firstRow) * side

    return [
      [firstRow, firstColumn],
      [secondRow, secondColumn],
      [secondRow + rowOffset, secondColumn + columnOffset],
      [firstRow + rowOffset, firstColumn + columnOffset],
    ]
  })

const squareKey = (square: Square) => square.map(pointKey).sort().join("|")
const countUnique = (squares: readonly Square[]) => new Set(squares.map(squareKey)).size

const isAxisAligned = ([[firstRow, firstColumn], [secondRow, secondColumn]]: Square) =>
  firstRow === secondRow || firstColumn === secondColumn

const squares = pairs(trees)
  .flatMap(([firstTree, secondTree]) => squaresFromEdge(firstTree, secondTree))
  .filter((square) => square.every((corner) => treesSet.has(pointKey(corner))))

console.log(`Part 1: ${countUnique(squares.filter(isAxisAligned))}`)
console.log(`Part 2: ${countUnique(squares)}`)

console.timeEnd("elapsed")
