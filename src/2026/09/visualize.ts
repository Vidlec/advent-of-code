export type SolveStep = { row: number; col: number; pass: number; phase: number }

type Options = {
  original?: string[][] //* the input, to tell repaired tiles from given ones
  history?: SolveStep[] //* solved tiles in the order they were solved, enables the "solving" view
  title?: string
}

//* Writes a self-contained HTML file: zoom with the wheel, drag to pan, play or scrub
export const writeHtml = async (
  grid: string[][],
  path: string,
  { original, history, title = "Day 9 — loop" }: Options = {}
) => {
  const data = JSON.stringify({
    rows: grid.map((line) => line.join("")),
    original: original?.map((line) => line.join("")) ?? null,
    history: history?.map(({ row, col, pass, phase }) => [row, col, pass, phase]) ?? null,
  })

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  html, body { margin: 0; height: 100%; background: #0d0f14; color: #c9d1d9; font: 13px ui-monospace, Menlo, monospace; overflow: hidden; }
  canvas { display: block; cursor: grab; }
  canvas:active { cursor: grabbing; }
  .panel { position: fixed; background: #161b22cc; backdrop-filter: blur(6px); border: 1px solid #30363d; border-radius: 8px; }
  #bar { left: 12px; right: 12px; bottom: 12px; display: flex; gap: 12px; align-items: center; padding: 8px 12px; }
  #bar input[type=range] { flex: 1; }
  #info { top: 12px; left: 12px; padding: 6px 10px; }
  #legend { top: 12px; right: 12px; padding: 6px 10px; display: none; align-items: center; gap: 8px; }
  #legend .ramp { width: 140px; height: 8px; border-radius: 4px; }
  button, select { background: #21262d; color: inherit; border: 1px solid #30363d; border-radius: 6px; padding: 4px 10px; font: inherit; cursor: pointer; }
  button:hover { background: #30363d; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="info" class="panel"></div>
<div id="legend" class="panel"><span>pass 1</span><div class="ramp"></div><span id="lastPass"></span></div>
<div id="bar" class="panel">
  <select id="mode"></select>
  <button id="play">▶ Play</button>
  <input id="scrub" type="range" min="0" value="0">
  <span id="step"></span>
  <button id="fit">Fit</button>
</div>
<script>
const { rows, original, history } = ${data}
const height = rows.length, width = rows[0].length
const OPEN = { "|": 5, "-": 10, F: 6, "7": 12, L: 3, J: 9 }
const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]
const $ = (id) => document.getElementById(id)

// * Order of every tile along the loop
const order = new Int32Array(width * height).fill(-1)
let loopLength = 0
{
  const start = rows.join("").search(/[|\\-F7LJ]/)
  let [r, c, from] = [Math.floor(start / width), start % width, -1]
  while (start !== -1 && order[r * width + c] === -1) {
    order[r * width + c] = loopLength++
    const mask = OPEN[rows[r]?.[c]] ?? 0
    const d = [0, 1, 2, 3].find((d) => mask & (1 << d) && d !== from)
    if (d === undefined) break
    ;[r, c, from] = [r + DIRS[d][0], c + DIRS[d][1], (d + 2) % 4]
  }
}

// * When each tile got solved (-1 = given in the input)
const solvedAt = new Int32Array(width * height).fill(-1)
history?.forEach(([r, c], i) => (solvedAt[r * width + c] = i))
const passes = history ? Math.max(1, ...history.map((h) => h[2])) : 1
const passHue = (pass) => 200 - ((pass - 1) / Math.max(1, passes - 1)) * 200 // * blue -> red

const damaged = original ? [...original.join("")].filter((t) => t === ".").length : 0
$("info").textContent = width + "×" + height + " · loop " + loopLength + " tiles" + (original ? " · " + damaged + " damaged" : "")

const modes = { loop: "Loop order", ...(history && { solve: "Solving", chains: "Chains (disjoint set)" }) }
$("mode").innerHTML = Object.entries(modes).map(([v, t]) => "<option value=" + v + ">" + t + "</option>").join("")
if (history) $("mode").value = "solve"
$("lastPass").textContent = "pass " + passes
$("legend").querySelector(".ramp").style.background =
  "linear-gradient(to right, " + [0, 0.25, 0.5, 0.75, 1].map((t) => "hsl(" + passHue(1 + t * (passes - 1)) + " 85% 60%)").join(",") + ")"

const canvas = $("c")
const ctx = canvas.getContext("2d")
const scrub = $("scrub")
const mode = () => $("mode").value
const steps = () => (mode() === "loop" ? loopLength : history.length)

const setMode = () => {
  scrub.max = steps()
  scrub.value = mode() === "loop" ? steps() : 0
  $("legend").style.display = mode() === "solve" ? "flex" : "none"
  draw()
}

// * Disjoint set over the tiles visible at a step: the same chains the solver tracks
const parent = new Int32Array(width * height)
const find = (i) => {
  while (parent[i] !== i) i = parent[i] = parent[parent[i]] // * path halving
  return i
}
const visibleAt = (cell, upTo) => {
  const repaired = original && original[Math.floor(cell / width)][cell % width] === "."
  return OPEN[rows[Math.floor(cell / width)][cell % width]] && (solvedAt[cell] === -1 ? !repaired : solvedAt[cell] < upTo)
}
const chainsAt = (upTo) => {
  for (let i = 0; i < parent.length; i++) parent[i] = i
  for (let cell = 0; cell < parent.length; cell++) {
    if (!visibleAt(cell, upTo)) continue
    const mask = OPEN[rows[Math.floor(cell / width)][cell % width]]
    const right = cell + 1, down = cell + width
    if (mask & 2 && cell % width < width - 1 && visibleAt(right, upTo) && OPEN[rows[Math.floor(right / width)][right % width]] & 8)
      parent[find(right)] = find(cell)
    if (mask & 4 && down < parent.length && visibleAt(down, upTo) && OPEN[rows[Math.floor(down / width)][down % width]] & 1)
      parent[find(down)] = find(cell)
  }
  // * Name each chain after its smallest cell, so a chain keeps its colour while it absorbs others
  const id = new Int32Array(parent.length).fill(-1)
  const size = new Map()
  let count = 0
  for (let cell = 0; cell < parent.length; cell++) {
    if (!visibleAt(cell, upTo)) continue
    const root = find(cell)
    if (id[root] === -1) { id[root] = cell; count++ }
    id[cell] = id[root]
    size.set(id[cell], (size.get(id[cell]) ?? 0) + 1)
  }
  return { id, size, count }
}
const chainHue = (id) => (Math.imul(id + 1, 2654435761) >>> 0) % 360

let view = { scale: 1, x: 0, y: 0 }
const fit = () => {
  const scale = Math.min(innerWidth / width, (innerHeight - 70) / height) * 0.95
  view = { scale, x: (innerWidth - width * scale) / 2, y: (innerHeight - 60 - height * scale) / 2 }
}

const pipe = (r, c, mask, color) => {
  ctx.strokeStyle = color
  ctx.beginPath()
  for (let d = 0; d < 4; d++)
    if (mask & (1 << d)) {
      ctx.moveTo(c + 0.5, r + 0.5)
      ctx.lineTo(c + 0.5 + DIRS[d][1] * 0.5, r + 0.5 + DIRS[d][0] * 0.5)
    }
  ctx.stroke()
  // * round the corner inside the tile, without spilling into neighbours
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(c + 0.5, r + 0.5, 0.21, 0, Math.PI * 2)
  ctx.fill()
}

const draw = () => {
  const dpr = devicePixelRatio || 1
  canvas.width = innerWidth * dpr
  canvas.height = innerHeight * dpr
  canvas.style.width = innerWidth + "px"
  canvas.style.height = innerHeight + "px"
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = "#0d0f14"
  ctx.fillRect(0, 0, innerWidth, innerHeight)
  ctx.translate(view.x, view.y)
  ctx.scale(view.scale, view.scale)

  const upTo = Number(scrub.value)
  const solving = mode() === "solve"
  const chains = mode() === "chains" ? chainsAt(upTo) : null
  const current = mode() !== "loop" && upTo > 0 ? history[upTo - 1] : null
  $("step").textContent = upTo + " / " + steps() + (current ? " · part " + current[3] + ", pass " + current[2] : "") +
    (chains ? " · " + chains.count + " chains, largest " + Math.max(0, ...chains.size.values()) : "")

  // * Only draw the visible part of the board
  const c0 = Math.max(0, Math.floor(-view.x / view.scale)), c1 = Math.min(width, Math.ceil((innerWidth - view.x) / view.scale))
  const r0 = Math.max(0, Math.floor(-view.y / view.scale)), r1 = Math.min(height, Math.ceil((innerHeight - view.y) / view.scale))

  ctx.lineCap = "butt"
  ctx.lineWidth = 0.42
  for (let r = r0; r < r1; r++)
    for (let c = c0; c < c1; c++) {
      const cell = r * width + c
      const tile = rows[r][c]
      if (tile === "#") {
        ctx.fillStyle = "#2a2f3a"
        ctx.fillRect(c + 0.06, r + 0.06, 0.88, 0.88)
        continue
      }
      const mask = OPEN[tile]
      const repaired = original && original[r][c] === "."

      if (chains) {
        if (chains.id[cell] === -1) {
          ctx.fillStyle = "#f0883e" // * still damaged
          ctx.fillRect(c + 0.38, r + 0.38, 0.24, 0.24)
        } else {
          const id = chains.id[cell]
          const fresh = solvedAt[cell] !== -1 && upTo - solvedAt[cell] <= Math.max(3, steps() / 400)
          pipe(r, c, mask, fresh ? "#ffffff" : "hsl(" + chainHue(id) + " 75% " + (chains.size.get(id) > 1 ? 58 : 30) + "%)")
        }
        continue
      }

      if (solving) {
        const at = solvedAt[cell]
        if (at === -1 && repaired) {
          ctx.fillStyle = "#f0883e" // * still damaged
          ctx.fillRect(c + 0.38, r + 0.38, 0.24, 0.24)
        } else if (at === -1) {
          pipe(r, c, mask, "#3a4150") // * given
        } else if (at >= upTo) {
          ctx.fillStyle = "#f0883e"
          ctx.fillRect(c + 0.38, r + 0.38, 0.24, 0.24)
        } else {
          const fresh = upTo - at <= Math.max(3, steps() / 400)
          pipe(r, c, mask, fresh ? "#ffffff" : "hsl(" + passHue(history[at][2]) + " 85% 60%)")
        }
        continue
      }

      const step = order[cell]
      if (!mask || step === -1 || step > upTo) {
        ctx.fillStyle = repaired ? "#f0883e" : "#30363d"
        ctx.fillRect(c + 0.42, r + 0.42, 0.16, 0.16)
        continue
      }
      const light = original ? (repaired ? 62 : 34) : 58
      pipe(r, c, mask, "hsl(" + (step / loopLength) * 360 + " 90% " + light + "%)")
    }
}

// * Zoom towards the cursor, drag to pan
canvas.addEventListener("wheel", (e) => {
  e.preventDefault()
  const scale = Math.min(80, Math.max(0.5, view.scale * Math.exp(-e.deltaY * 0.0015)))
  const factor = scale / view.scale
  view.x = e.clientX - (e.clientX - view.x) * factor
  view.y = e.clientY - (e.clientY - view.y) * factor
  view.scale = scale
  draw()
}, { passive: false })
let drag = null
canvas.addEventListener("pointerdown", (e) => { drag = [e.clientX - view.x, e.clientY - view.y]; canvas.setPointerCapture(e.pointerId) })
canvas.addEventListener("pointermove", (e) => { if (drag) { view.x = e.clientX - drag[0]; view.y = e.clientY - drag[1]; draw() } })
canvas.addEventListener("pointerup", () => (drag = null))

let playing = null
const play = $("play")
const stop = () => { cancelAnimationFrame(playing); playing = null; play.textContent = "▶ Play" }
play.onclick = () => {
  if (playing) return stop()
  if (Number(scrub.value) >= steps()) scrub.value = 0
  play.textContent = "⏸ Pause"
  const speed = Math.max(1, steps() / 480) // * about 8 seconds
  const tick = () => {
    scrub.value = Math.min(steps(), Number(scrub.value) + speed)
    draw()
    if (Number(scrub.value) >= steps()) return stop()
    playing = requestAnimationFrame(tick)
  }
  playing = requestAnimationFrame(tick)
}
scrub.oninput = draw
$("mode").onchange = () => { stop(); setMode() }
$("fit").onclick = () => { fit(); draw() }
addEventListener("resize", draw)
fit()
setMode()
</script>
</body>
</html>
`
  await Bun.write(path, html)
}
