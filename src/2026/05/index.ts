const inputFile = Bun.file("src/2026/05/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()

type Operation = (displayed: bigint) => bigint

const MAX = 9999n

const parseOperation = (label: string): Operation => {
  const button = label.slice(1, -1)

  if (button === "oct") return (displayed) => BigInt(displayed.toString(8))
  if (button === "bksp") return (displayed) => displayed / 10n

  if (button.startsWith("*")) {
    const factor = BigInt(button.slice(1))
    return (displayed) => displayed * factor
  }

  if (button.startsWith("/")) {
    const divisor = BigInt(button.slice(1))
    return (displayed) => displayed / divisor
  }

  if (button.includes("->")) {
    const [from, to] = button.split("->")
    return (displayed) => BigInt(displayed.toString().replaceAll(from, to))
  }

  return (displayed) => BigInt(displayed === 0n ? button : `${displayed}${button}`)
}

const capped =
  (operation: Operation): Operation =>
  (displayed) => {
    const result = operation(displayed)
    return result > MAX ? displayed : result
  }

// * TREE
const reachable = (operations: Operation[], presses: number): Set<bigint> =>
  Array.from({ length: presses }).reduce(
    ({ current, seen }) => {
      const next = [...current].flatMap((n) => operations.map((operation) => operation(n)))
      return { current: new Set(next), seen: new Set([...seen, ...next]) }
    },
    { current: new Set([0n]), seen: new Set([0n]) }
  ).seen

// * BFS
const findReachable = (
  operations: Operation[],
  current: bigint[] = [0n],
  reached: Set<bigint> = new Set([0n])
): Set<bigint> => {
  if (current.length === 0) return reached

  const results = current.flatMap((displayed) =>
    operations.map((operation) => operation(displayed))
  )
  const newlyReached = [...new Set(results)].filter((value) => !reached.has(value))

  return findReachable(operations, newlyReached, new Set([...reached, ...newlyReached]))
}

const operations = inputRaw.split(" ").map(parseOperation)
const operationsCapped = inputRaw.split(" ").map(parseOperation).map(capped)

const sum = (acc: number, value: bigint): number => Number(BigInt(acc) + value)

console.log("Part 1: ", [...reachable(operations, 3)].reduce(sum, 0))
console.log("Part 2: ", [...findReachable(operationsCapped)].reduce(sum, 0))

console.timeEnd("elapsed")
