import { createApiApp } from '../server/apiApp'

// Vercel invokes the same Express API as the local server, without app.listen().
export default createApiApp()
