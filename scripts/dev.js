import { spawn } from 'child_process'

console.log('🚀 Starting ABSSTEM Call Intelligence dev environment...')
console.log('  1. Express Backend Server (http://localhost:3001)')
console.log('  2. Vite Frontend Server  (http://localhost:5173 / 5175)')

const server = spawn('node', ['api/server.js'], { stdio: 'inherit', shell: true })
const vite = spawn('npx', ['vite'], { stdio: 'inherit', shell: true })

function cleanup() {
  console.log('\nStopping dev servers...')
  server.kill()
  vite.kill()
  process.exit(0)
}

process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)
process.on('exit', cleanup)
