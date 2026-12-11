const inputFile = Bun.file("src/2026/10/input.txt")
console.time("elapsed")

type Coords = [number, number]

type Robot = {
  size: number //* number of cells the robot can ever stand on
  move: number[] //* move[cell * 4 + direction] -> cell after broadcasting that direction
  shelter: boolean[] //* shelter[cell] -> is this cell an S
}

const inputRaw = await inputFile.text()
const mazes = inputRaw
  .trim()
  .split("\n\n")
  .map((mazeRaw) => mazeRaw.split("\n"))

const directions: Coords[] = [
  [-1, 0], //* TOP
  [0, 1], //* RIGHT
  [1, 0], //* BOTTOM
  [0, -1], //* LEFT
]

const applyDirection =
  ([row, col]: Coords) =>
  ([dRow, dCol]: Coords): Coords => [row + dRow, col + dCol]

const key = (coords: Coords) => coords.join(",")

const findAll = (maze: string[], value: string): Coords[] =>
  maze.flatMap((row, rowIndex) =>
    [...row].flatMap((col, colIndex) => (col === value ? [[rowIndex, colIndex] as Coords] : []))
  )

const sum = (a: number, b: number) => a + b
const product = (a: number, b: number) => a * b
const range = (length: number) => Array.from({ length }, (_, i) => i)

const pairs = (length: number) =>
  range(length).flatMap((a) =>
    range(length)
      .filter((b) => b > a)
      .map((b) => [a, b])
  )

const radixes = (robots: Robot[]) =>
  robots.map((_, i) =>
    robots
      .slice(0, i)
      .map((robot) => robot.size)
      .reduce(product, 1)
  )
const encode = (radix: number[]) => (cells: number[]) =>
  cells.reduce((acc, cell, i) => acc + cell * radix[i], 0)
const decode = (robots: Robot[], radix: number[]) => (state: number) =>
  robots.map((robot, i) => Math.floor(state / radix[i]) % robot.size)

const moveAll = (robots: Robot[]) => (cells: number[], direction: number) =>
  cells.map((cell, i) => robots[i].move[cell * 4 + direction])

const inShelter = (robots: Robot[]) => (cells: number[]) =>
  cells.every((cell, i) => robots[i].shelter[cell])

const buildRobot = (maze: string[], start: Coords): Robot => {
  const isWall = ([row, col]: Coords) => maze[row][col] === "#"
  const cells: Coords[] = [start]
  const ids = new Map([[key(start), 0]])

  for (let i = 0; i < cells.length; i++) {
    directions
      .map(applyDirection(cells[i]))
      .filter((coords) => !isWall(coords) && !ids.has(key(coords)))
      .forEach((coords) => ids.set(key(coords), cells.push(coords) - 1))
  }

  return {
    size: cells.length,
    move: cells.flatMap((coords) =>
      directions
        .map(applyDirection(coords))
        .map((target) => ids.get(key(isWall(target) ? coords : target))!)
    ),
    shelter: cells.map(([row, col]) => maze[row][col] === "S"),
  }
}

const distanceTable = (robots: Robot[]) => {
  const radix = radixes(robots)
  const states = range(robots.map((robot) => robot.size).reduce(product, 1))
  const cellsOf = decode(robots, radix)

  const parents = states.map((): number[] => [])
  states.forEach((state) =>
    range(4).forEach((direction) =>
      parents[encode(radix)(moveAll(robots)(cellsOf(state), direction))].push(state)
    )
  )

  const distance = states.map(() => -1)
  const queue = states.filter((state) => inShelter(robots)(cellsOf(state)))
  queue.forEach((state) => (distance[state] = 0))

  for (let i = 0; i < queue.length; i++) {
    parents[queue[i]]
      .filter((parent) => distance[parent] === -1)
      .forEach((parent) => {
        distance[parent] = distance[queue[i]] + 1
        queue.push(parent)
      })
  }

  return (cells: number[]) => distance[encode(radix)(cells)]
}

//* A*: the heuristic is the worst exact distance of any pair of robots (or of the lone robot)
const shortest = (maze: string[], starts: Coords[]): number => {
  const robots = starts.map((start) => buildRobot(maze, start))
  const groups = robots.length === 1 ? [[0]] : pairs(robots.length)

  const tables = groups.map((group) => ({
    group,
    distance: distanceTable(group.map((i) => robots[i])),
  }))
  const heuristic = (cells: number[]) =>
    Math.max(...tables.map(({ group, distance }) => distance(group.map((i) => cells[i]))))

  const toKey = encode(radixes(robots))
  const start = robots.map(() => 0)
  if (heuristic(start) === -1) return -1 //* some robots can never be sheltered together

  const best = new Map([[toKey(start), 0]])
  const buckets: number[][][] = []
  const push = (cells: number[], steps: number) =>
    (buckets[steps + heuristic(cells)] ??= []).push(cells)
  push(start, 0)

  for (let f = 0; f < buckets.length; f++) {
    for (const cells of buckets[f] ?? []) {
      const steps = best.get(toKey(cells))!
      if (steps + heuristic(cells) !== f) continue //* stale entry, a shorter route got here first
      if (inShelter(robots)(cells)) return steps

      range(4)
        .map((direction) => moveAll(robots)(cells, direction))
        .filter((next) => heuristic(next) !== -1 && (best.get(toKey(next)) ?? Infinity) > steps + 1)
        .forEach((next) => {
          best.set(toKey(next), steps + 1)
          push(next, steps + 1)
        })
    }
  }

  return -1
}

const part1 = mazes
  .map((maze) =>
    findAll(maze, "@")
      .map((coords) => shortest(maze, [coords]))
      .reduce(sum)
  )
  .reduce(product, 1)

const part2 = mazes.map((maze) => shortest(maze, findAll(maze, "@"))).reduce(product, 1)

console.log("Part 1: ", part1)
console.log("Part 2: ", part2)

console.timeEnd("elapsed")
