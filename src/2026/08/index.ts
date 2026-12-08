const inputFile = Bun.file("src/2026/08/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()
const [seed, start, length] = [
  ...inputRaw
    .trim()
    .matchAll(/\: (.*)/g)
    .map(([_, value], index) => (index === 0 ? value : Number(value))),
] as [string, number, number]

const startOffset = 100000000000000
const seedLength = seed.length

const lengthAt = (step: number) => seedLength + (step * (step + 1)) / 2

const findStep = (position: number) => {
  const offset = position - seedLength
  const squareArea = 8 * offset + 1 // * Make a square
  const squareSide = Math.sqrt(squareArea)
  return Math.floor((squareSide - 1) / 2)
}

const charAt = (position: number): string => {
  if (position < seedLength) return seed[position]
  const step = findStep(position)
  const offset = position - lengthAt(step)

  return charAt(2 * step - offset)
}

const extract = (from: number) => {
  return Array.from({ length }, (_, index) => charAt(from - 1 + index)).join("")
}

console.log("Part 1:", extract(start))
console.log("Part 2:", extract(startOffset + start))

console.timeEnd("elapsed")
