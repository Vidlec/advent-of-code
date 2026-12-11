const inputFile = Bun.file("src/2026/11/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()
const lines = inputRaw.trim().split("\n")

type Rule = Readonly<{ target: string; operation: string; condition: string }>
const pattern = /^\s*(?<target>\w+)\s*=\s*(?<operation>.+?)(?:\s+if\s+(?<condition>.+?))?\s*$/

const parse = (line: string) => pattern.exec(line)?.groups as Rule

const solve = (lines: string[]) =>
  lines.reduce((acc, value) => {
    const { operation, condition } = parse(value)

    if (condition && !eval(condition)) {
      return acc
    }

    return eval(operation)
  }, 2026)

type Interval = readonly [start: number, end: number]
type Condition = Readonly<{ operator: "<" | ">"; limit: number }>
type Instruction = Readonly<{ kind: "add" | "subtract"; operand: number; condition?: Condition }>

const additionPattern = /^acc\s*\+\s*(-?\d+)$/
const subtractionPattern = /^(-?\d+)\s*-\s*acc$/
const conditionPattern = /^acc\s*([<>])\s*(-?\d+)$/

const parseCondition = (text: string): Condition => {
  const [, operator, limit] = conditionPattern.exec(text)!
  return { operator: operator as Condition["operator"], limit: Number(limit) }
}

const parseInstruction = (line: string): Instruction => {
  const { operation, condition } = parse(line)
  const parsedCondition = condition ? parseCondition(condition) : undefined

  const addition = additionPattern.exec(operation)
  if (addition) {
    return { kind: "add", operand: Number(addition[1]), condition: parsedCondition }
  }

  const subtraction = subtractionPattern.exec(operation)!
  return { kind: "subtract", operand: Number(subtraction[1]), condition: parsedCondition }
}

const undoOperation =
  ({ kind, operand }: Instruction) =>
  ([start, end]: Interval): Interval =>
    kind === "add" ? [start - operand, end - operand] : [operand - end, operand - start]

const conditionAsInterval = ({ operator, limit }: Condition, holds: boolean): Interval => {
  if (operator === "<") {
    return holds ? [-Infinity, limit - 1] : [limit, Infinity]
  }
  return holds ? [limit + 1, Infinity] : [-Infinity, limit]
}

const intersect = ([startA, endA]: Interval, [startB, endB]: Interval): Interval | undefined => {
  const start = Math.max(startA, startB)
  const end = Math.min(endA, endB)
  return start <= end ? [start, end] : undefined
}

const isDefined = <T>(value: T | undefined): value is T => value !== undefined

const mergeTouching = (intervals: Interval[]): Interval[] =>
  intervals
    .sort(([startA], [startB]) => startA - startB)
    .reduce<Interval[]>((merged, [start, end]) => {
      const previous = merged.at(-1)

      if (previous && start <= previous[1] + 1) {
        merged[merged.length - 1] = [previous[0], Math.max(previous[1], end)]
      } else {
        merged.push([start, end])
      }
      return merged
    }, [])

const findPredecessors = (intervals: readonly Interval[], instruction: Instruction): Interval[] => {
  const { condition, kind } = instruction
  const undoInterval = undoOperation(instruction)

  if (!condition) {
    const undone = intervals.map(undoInterval)
    return kind === "add" ? undone : undone.reverse()
  }

  const whenHolds = conditionAsInterval(condition, true)
  const whenFails = conditionAsInterval(condition, false)

  return mergeTouching(
    intervals.flatMap((interval) =>
      [intersect(undoInterval(interval), whenHolds), intersect(interval, whenFails)].filter(
        isDefined
      )
    )
  )
}

const countLocations = (lines: readonly string[], item: number): number =>
  lines
    .map(parseInstruction)
    .reduceRight(findPredecessors, [[item, item]] as Interval[])
    .reduce((total, [start, end]) => total + (end - start + 1), 0)

console.log("Part 1: ", solve(lines))
console.log("Part 2: ", countLocations(lines, 2026))

console.timeEnd("elapsed")
