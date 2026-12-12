#!/usr/bin/env node

const { execSync } = require('node:child_process')

// Production deploys apply pending migrations before building, so new code never goes live
// against an old schema. A failed migration fails the build, and the last deployment keeps
// serving. Preview and local builds (VERCEL_ENV unset) never touch a hosted database.
const shouldRunMigrations = process.env.VERCEL_ENV === 'production'

if (shouldRunMigrations) {
  console.log('Running database migrations...')
  try {
    execSync('pnpm run db:migrate', { stdio: 'inherit' })
  } catch (error) {
    console.error('Migration failed:', error.message)
    process.exit(1)
  }
} else {
  console.log('Not a production build, so migrations are skipped')
}

console.log('Building Next.js...')
try {
  execSync('pnpm run build:next', { stdio: 'inherit' })
} catch (error) {
  console.error('Build failed:', error.message)
  process.exit(1)
}
