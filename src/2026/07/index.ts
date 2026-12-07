const inputFile = Bun.file("src/2026/07/input.txt")
console.time("elapsed")

type Coords = [number, number]
type Entry =
  | { kind: "at"; coords: Coords }
  | { kind: "from"; offset: Coords; from: string }
  | { kind: "between"; between: [string, string] }
type Weights = Map<string, number>
type Equation = { weights: Weights; total: Coords }
type Rules = Map<string, Equation>
type Clue = [string, Entry]

const TOLERANCE = 1e-9
const inputRaw = await inputFile.text()

const parseCoords = (s: string): Coords => {
  const [x, y] = s.split(",").map(Number)
  return [x, y]
}

const parseLine = (line: string): [string, Entry] => {
  const words = line.trim().split(/\s+/)
  const [key] = words

  if (words[2] === "at") return [key, { kind: "at", coords: parseCoords(words[3]) }]
  if (words[2] === "between") return [key, { kind: "between", between: [words[3], words[5]] }]
  if (words[3] === "from")
    return [key, { kind: "from", offset: parseCoords(words[2]), from: words[4] }]

  throw new Error(`Unparsable line: "${line}"`)
}

const clues: Clue[] = inputRaw
  .split(/\r?\n/)
  .filter((line) => line.trim() !== "")
  .map(parseLine)

const isZero = (value: number) => Math.abs(value) < TOLERANCE

const composeWeights = (terms: [string, number][]): Weights => {
  const weights = new Map<string, number>()
  for (const [key, weight] of terms) weights.set(key, (weights.get(key) ?? 0) + weight)
  return weights
}

const createEquation = (key: string, entry: Entry): Equation => {
  if (entry.kind === "at") return { weights: composeWeights([[key, 1]]), total: entry.coords }
  if (entry.kind === "from") {
    return {
      weights: composeWeights([
        [key, 1],
        [entry.from, -1],
      ]),
      total: entry.offset,
    }
  }
  const [first, second] = entry.between
  return {
    weights: composeWeights([
      [key, 2],
      [first, -1],
      [second, -1],
    ]),
    total: [0, 0],
  }
}

const addEquation = (equation: Equation, other: Equation, factor: number): Equation => {
  const weights = new Map(equation.weights)

  for (const [key, weight] of other.weights) {
    const nextWeight = (weights.get(key) ?? 0) + factor * weight
    if (isZero(nextWeight)) weights.delete(key)
    else weights.set(key, nextWeight)
  }

  return {
    weights,
    total: [
      equation.total[0] + factor * other.total[0],
      equation.total[1] + factor * other.total[1],
    ],
  }
}

const multiplyEquation = ({ weights, total }: Equation, factor: number): Equation => ({
  weights: new Map([...weights].map(([key, weight]) => [key, weight * factor])),
  total: [total[0] * factor, total[1] * factor],
})

const substituteRule = (equation: Equation, key: string, rule: Equation): Equation => {
  const weight = equation.weights.get(key)
  return weight === undefined ? equation : addEquation(equation, rule, -weight)
}

const substituteRules = (equation: Equation, rules: Rules): Equation =>
  [...equation.weights.keys()].reduce((current, key) => {
    const rule = rules.get(key)
    return rule ? substituteRule(current, key, rule) : current
  }, equation)

const composeRules = (clues: Clue[]): Rules => {
  const rules = new Map<string, Equation>()

  for (const [key, entry] of clues) {
    const equation = substituteRules(createEquation(key, entry), rules)

    if (equation.weights.size === 0) {
      if (!equation.total.every(isZero)) throw new Error(`Clue for ${key} contradicts the others`)
      continue
    }

    const [ruleKey, weight] = equation.weights.entries().next().value!
    const rule = multiplyEquation(equation, 1 / weight)

    for (const [otherKey, otherRule] of rules) {
      if (otherRule.weights.has(ruleKey))
        rules.set(otherKey, substituteRule(otherRule, ruleKey, rule))
    }
    rules.set(ruleKey, rule)
  }

  return rules
}

const rules = composeRules(clues)

const resolve = (key: string): Coords => {
  const rule = rules.get(key)
  if (rule) return rule.total
  throw new Error(`Point ${key} is underdetermined`)
}

console.log("Part 1: ", resolve("SHOVEL").join(","))
console.log(`Part 2:`, resolve("X").join(","))

console.timeEnd("elapsed")
