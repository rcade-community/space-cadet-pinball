import './style.css'
import { PLAYER_1, PLAYER_2, SYSTEM } from '@rcade/plugin-input-classic'

const canvas = document.getElementById('canvas')
const statusElement = document.getElementById('status')
const cheatNotification = document.getElementById('cheat-notification')

let notificationTimeout = null

function showCheatNotification(message) {
  if (notificationTimeout) {
    clearTimeout(notificationTimeout)
  }
  cheatNotification.textContent = message
  cheatNotification.classList.add('visible')
  notificationTimeout = setTimeout(() => {
    cheatNotification.classList.remove('visible')
  }, 2000)
}

// RCade control to keyboard mapping
// P1 A -> 'z' (left flipper)
// P2 B -> '/' (right flipper)
// P1 B -> 'x' (left nudge)
// P2 A -> '.' (right nudge)
// P1/P2 Down -> ' ' (space - launch ball)
// P1/P2 Up -> up arrow
const controlMap = [
  { control: 'P1_A', key: 'z', code: 'KeyZ', keyCode: 90 },
  { control: 'P2_B', key: '/', code: 'Slash', keyCode: 191 },
  { control: 'P1_B', key: 'x', code: 'KeyX', keyCode: 88 },
  { control: 'P2_A', key: '.', code: 'Period', keyCode: 190 },
  { control: 'P1_down', key: ' ', code: 'Space', keyCode: 32 },
  { control: 'P2_down', key: ' ', code: 'Space', keyCode: 32 },
  { control: 'P1_up', key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  { control: 'P2_up', key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  // Additional controls for Konami code (no key mapping, just for cheat detection)
  { control: 'P1_left', key: null, code: null, keyCode: null },
  { control: 'P2_left', key: null, code: null, keyCode: null },
  { control: 'P1_right', key: null, code: null, keyCode: null },
  { control: 'P2_right', key: null, code: null, keyCode: null },
  { control: 'P1_start', key: null, code: null, keyCode: null },
  { control: 'P2_start', key: null, code: null, keyCode: null }
]

// Track pressed state to detect changes
const pressedState = {}
for (const mapping of controlMap) {
  pressedState[mapping.control] = false
}

// Konami code cheat system
// Sequence: up up down down left right left right B A P1 P2 + direction for cheat
const KONAMI_SEQUENCE = [
  'up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'B', 'A', 'P1', 'P2'
]

const CHEAT_CODES = {
  down: 'gmax',
  up: 'rmax',
  left: 'bmax',
  right: '1max'
}

let konamiBuffer = []
let konamiComplete = false
let konamiTimeout = null

function resetKonami() {
  konamiBuffer = []
  konamiComplete = false
  if (konamiTimeout) {
    clearTimeout(konamiTimeout)
    konamiTimeout = null
  }
}

function typeCheatCode(code) {
  // Type each key sequentially with delays
  const chars = [...code]
  let index = 0

  function typeNextChar() {
    if (index >= chars.length) return

    const char = chars[index]
    const keyCode = char.toUpperCase().charCodeAt(0)
    const codePrefix = /[0-9]/.test(char) ? 'Digit' : 'Key'

    const downEvent = new KeyboardEvent('keydown', {
      key: char,
      code: `${codePrefix}${char.toUpperCase()}`,
      keyCode: keyCode,
      which: keyCode,
      bubbles: true,
      cancelable: true
    })

    canvas.dispatchEvent(downEvent)
    document.dispatchEvent(downEvent)
    window.dispatchEvent(downEvent)

    // Release key after short delay
    setTimeout(() => {
      const upEvent = new KeyboardEvent('keyup', {
        key: char,
        code: `${codePrefix}${char.toUpperCase()}`,
        keyCode: keyCode,
        which: keyCode,
        bubbles: true,
        cancelable: true
      })
      canvas.dispatchEvent(upEvent)
      document.dispatchEvent(upEvent)
      window.dispatchEvent(upEvent)

      index++
      // Type next character after a delay
      setTimeout(typeNextChar, 50)
    }, 50)
  }

  typeNextChar()
}

function handleKonamiInput(input) {
  // Reset timeout on any input
  if (konamiTimeout) {
    clearTimeout(konamiTimeout)
  }
  konamiTimeout = setTimeout(resetKonami, 3000) // Reset if no input for 3 seconds

  if (konamiComplete) {
    // We've completed the sequence, now waiting for direction to select cheat
    if (CHEAT_CODES[input]) {
      const cheatCode = CHEAT_CODES[input]
      console.log(`Konami cheat activated: ${cheatCode}`)
      showCheatNotification(`CHEAT: ${cheatCode.toUpperCase()}`)
      typeCheatCode(cheatCode)
      resetKonami()
    }
    return
  }

  // Check if input matches next expected in sequence
  const expectedIndex = konamiBuffer.length
  if (expectedIndex < KONAMI_SEQUENCE.length) {
    if (KONAMI_SEQUENCE[expectedIndex] === input) {
      konamiBuffer.push(input)
      console.log(`Konami progress: ${konamiBuffer.join(' ')} (${konamiBuffer.length}/${KONAMI_SEQUENCE.length})`)

      // Check if sequence is complete
      if (konamiBuffer.length === KONAMI_SEQUENCE.length) {
        konamiComplete = true
        console.log('Konami code entered! Press a direction to activate cheat:')
        console.log('  Down = gmax, Up = rmax, Left = bmax, Right = 1max')
        showCheatNotification('KONAMI CODE ENTERED!')
      }
    } else {
      // Wrong input, reset
      resetKonami()
      // But check if this input could start a new sequence
      if (KONAMI_SEQUENCE[0] === input) {
        konamiBuffer.push(input)
        konamiTimeout = setTimeout(resetKonami, 3000)
      }
    }
  }
}

// Map control names to konami input names
function getKonamiInput(control) {
  if (control === 'P1_up' || control === 'P2_up') return 'up'
  if (control === 'P1_down' || control === 'P2_down') return 'down'
  if (control === 'P1_left' || control === 'P2_left') return 'left'
  if (control === 'P1_right' || control === 'P2_right') return 'right'
  if (control === 'P1_B' || control === 'P2_B') return 'B'
  if (control === 'P1_A' || control === 'P2_A') return 'A'
  if (control === 'P1_start') return 'P1'
  if (control === 'P2_start') return 'P2'
  return null
}

function dispatchKey(mapping, type) {
  const event = new KeyboardEvent(type, {
    key: mapping.key,
    code: mapping.code,
    keyCode: mapping.keyCode,
    which: mapping.keyCode,
    bubbles: true,
    cancelable: true
  })
  document.dispatchEvent(event)
}

function getControlState(control) {
  if (control === 'P1_A') return PLAYER_1.A
  if (control === 'P1_B') return PLAYER_1.B
  if (control === 'P2_A') return PLAYER_2.A
  if (control === 'P2_B') return PLAYER_2.B
  if (control === 'P1_down') return PLAYER_1.DPAD.down
  if (control === 'P2_down') return PLAYER_2.DPAD.down
  if (control === 'P1_up') return PLAYER_1.DPAD.up
  if (control === 'P2_up') return PLAYER_2.DPAD.up
  if (control === 'P1_left') return PLAYER_1.DPAD.left
  if (control === 'P2_left') return PLAYER_2.DPAD.left
  if (control === 'P1_right') return PLAYER_1.DPAD.right
  if (control === 'P2_right') return PLAYER_2.DPAD.right
  if (control === 'P1_start') return SYSTEM.ONE_PLAYER
  if (control === 'P2_start') return SYSTEM.TWO_PLAYER
  return false
}

function updateControls() {
  for (const mapping of controlMap) {
    const isPressed = getControlState(mapping.control)
    if (isPressed && !pressedState[mapping.control]) {
      // Handle Konami code input on button press
      const konamiInput = getKonamiInput(mapping.control)
      if (konamiInput) {
        handleKonamiInput(konamiInput)
      }
      // Only dispatch key events for controls with key mappings
      if (mapping.key !== null) {
        dispatchKey(mapping, 'keydown')
      }
    } else if (!isPressed && pressedState[mapping.control]) {
      if (mapping.key !== null) {
        dispatchKey(mapping, 'keyup')
      }
    }
    pressedState[mapping.control] = isPressed
  }

  requestAnimationFrame(updateControls)
}

updateControls()

// Set up the Emscripten Module
window.Module = {
  canvas: canvas,
  print: function(text) {
    console.log(text)
  },
  printErr: function(text) {
    console.error(text)
  },
  setStatus: function(text) {
    if (!text) {
      statusElement.style.display = 'none'
      return
    }
    // Parse progress from text like "Downloading... (50/100)"
    const match = text.match(/\((\d+)\/(\d+)\)/)
    if (match) {
      const current = parseInt(match[1])
      const total = parseInt(match[2])
      const percent = Math.round((current / total) * 100)
      statusElement.textContent = `Downloading... ${percent}%`
    } else {
      statusElement.textContent = text
    }
  },
  monitorRunDependencies: function(left) {
    if (left === 0) {
      statusElement.style.display = 'none'
    }
  }
}

// Handle WebGL context loss
canvas.addEventListener('webglcontextlost', function(e) {
  alert('WebGL context lost. Please reload the page.')
  e.preventDefault()
}, false)

// RCade display dimensions
const RCADE_WIDTH = 336
const RCADE_HEIGHT = 262

// Scale canvas to fit RCade display
function scaleCanvas() {
  const gameWidth = canvas.width
  const gameHeight = canvas.height
  if (gameWidth === 0 || gameHeight === 0) return

  const scaleX = RCADE_WIDTH / gameWidth
  const scaleY = RCADE_HEIGHT / gameHeight
  const scale = Math.min(scaleX, scaleY)

  canvas.style.transformOrigin = 'top left'
  canvas.style.transform = `scale(${scale})`
}

// Watch for canvas size changes and rescale
const resizeObserver = new ResizeObserver(() => scaleCanvas())
resizeObserver.observe(canvas)
window.addEventListener('resize', scaleCanvas)

// Load the Space Cadet Pinball script
const script = document.createElement('script')
script.src = '/SpaceCadetPinball.js'
script.async = true
document.body.appendChild(script)
