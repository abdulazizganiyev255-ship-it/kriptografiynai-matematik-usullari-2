import path from 'node:path'
import { createApp } from './httpApp'

// The worker is bundled before Vercel packages the Node.js functions.
export default createApp(path.resolve(process.cwd(), 'server/mathWorker.bundle.cjs'))
