const inputFile = Bun.file("src/2026/04/input.txt")
console.time("elapsed")

const inputRaw = await inputFile.text()
const barcodes = inputRaw.trim().split("\n")

const WILDCARD = "?"

const fitsLength = (chars: string[], length: number) => {
  const slots = Array(length).fill(WILDCARD)

  return chars.every((char, position) => {
    if (char === WILDCARD) return true
    const slot = position % length
    if (slots[slot] === WILDCARD) slots[slot] = char
    return slots[slot] === char
  })
}

const minimumInstructions = (barcode: string) => {
  const chars = [...barcode]
  const colors = new Set(chars.filter((char) => char !== WILDCARD))
  if (colors.size <= 1) return 1

  for (let length = colors.size; length < barcode.length; length++) {
    if (fitsLength(chars, length)) return length
  }
  return barcode.length
}

console.log(
  "Part 1: ",
  barcodes.map(minimumInstructions).reduce((a, b) => a + b)
)

console.log("Part 2: ", minimumInstructions(barcodes.join("")))

console.timeEnd("elapsed")
