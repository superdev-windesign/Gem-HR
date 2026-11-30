// Local server entry — runs the Express app on a port (npm run server / npm start).
import { createApp } from './app.js'
import { client, databaseKind } from './db.js'

const PORT = process.env.PORT || 8787
const server = createApp().listen(PORT, process.env.HOST || '127.0.0.1', () =>
  console.log(`Windesign OS API → port ${PORT} (${databaseKind})`)
)
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
  server.close(() => { client.close(); process.exit(0) })
})
