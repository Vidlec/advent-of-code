const inputFile = Bun.file("src/2026/02/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()
const waypoints = "roygbv"

const program = [...inputRaw.trim()]

const buildDistances = (s: string) => {
  const chars = [...s]
  const cutoff = chars.length
  return Object.fromEntries(
    chars.map((from, fromIndex) => [
      from,
      Object.fromEntries(
        chars.map((to, toIndex) => [to, (toIndex - fromIndex + cutoff) % cutoff || 6])
      ),
    ])
  )
}

const distances = buildDistances(waypoints)

const distance = program.reduce(
  (acc, char) => acc + distances[waypoints[acc % waypoints.length]][char],
  0
)

console.log(`Part 1: ${distance}`)

const counts = program.reduce<Record<string, number>>(
  (acc, char) => ({ ...acc, [char]: (acc[char] ?? 0) + 1 }),
  {}
)

const travel = (current: string, counts: Record<string, number>, total: number): number => {
  const next = Object.keys(counts)
    .filter((char) => counts[char] > 0)
    .reduce<string | undefined>(
      (best, char) =>
        best === undefined || distances[current][char] > distances[current][best] ? char : best,
      undefined
    )

  if (next === undefined) return total
  const used = next === current ? counts[next] : 1

  return travel(
    next,
    { ...counts, [next]: counts[next] - used },
    total + used * distances[current][next]
  )
}

const part2 = travel("r", counts, 0)

console.log(`Part 2: ${part2}`)

console.timeEnd("elapsed")
