import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import multer from 'multer'
import mongoose from 'mongoose'
import { pathToFileURL } from 'node:url'
import publicOutfitsRouter from './routes/publicOutfits.js'
import adminRouter from './routes/admin.js'

const app = express()
const port = Number(process.env.PORT || 3000)
const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

app.use(helmet())
app.use(cors({
  origin: allowedOrigin,
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json({ limit: '16kb' }))

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.use('/api', publicOutfitsRouter)
app.use('/api/admin', adminRouter)

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Each photo must be 5 MB or smaller.'
      : error.code === 'LIMIT_FILE_COUNT'
        ? 'Upload no more than 5 photos.'
        : 'Please upload valid JPG, PNG, or WebP photos.'
    response.status(400).json({ error: message })
    return
  }
  if (error.message === 'Photos must be JPG, PNG, or WebP files.') {
    response.status(400).json({ error: error.message })
    return
  }
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    response.status(400).json({ error: 'The submitted outfit details are invalid.' })
    return
  }
  if (error.message === 'Not allowed by CORS') {
    response.status(403).json({ error: 'This origin is not allowed.' })
    return
  }
  if (error instanceof SyntaxError && 'body' in error) {
    response.status(400).json({ error: 'The request body is not valid JSON.' })
    return
  }
  console.error('API request failed:', error)
  response.status(500).json({ error: 'Something went wrong. Please try again.' })
})

export { app }

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to start the API.')
  }
  await mongoose.connect(process.env.MONGODB_URI)
  app.listen(port, () => {
    console.log(`Libaas API listening on port ${port}`)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  start().catch((error) => {
    console.error('Libaas API could not start:', error.message)
    process.exitCode = 1
  })
}
