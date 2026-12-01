const inputFile = Bun.file("src/2026/01/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()

const numbers = inputRaw.split("\n").map(Number)
const frequency = new Map()

numbers.forEach((number) => {
  const current = frequency.get(number)
  if (current) {
    return frequency.set(number, current + 1)
  }
  frequency.set(number, 1)
})

const entries = [...frequency.entries()]

const part1 = entries
  .sort(([_, valueA], [__, valueB]) => valueB - valueA)
  .map(([key]) => key)
  .splice(0, 3)

console.log(`Part 1: ${part1.reduce((acc, value) => acc * value)}`)

const part2 = entries
  .sort(([_, valueA], [__, valueB]) => valueA - valueB)
  .map(([key]) => key)
  .splice(0, 3)

console.log(`Part 2: ${part2.reduce((acc, value) => acc * value)}`)
console.timeEnd("elapsed")
