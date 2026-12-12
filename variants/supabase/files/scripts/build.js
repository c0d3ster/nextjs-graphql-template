#!/usr/bin/env node

const { execFileSync } = require('node:child_process')

// Production deploys push pending Supabase migrations before building, so new code never goes
// live against an old schema. A failed migration fails the build, and the last deployment keeps
// serving. Preview and local builds (VERCEL_ENV unset) never touch a hosted database.
//
// Migrations need a direct or session connection (port 5432), not the transaction pooler. The
// Vercel Supabase integration sets POSTGRES_URL_NON_POOLING. Without it, set SUPABASE_DB_URL to
// the session pooler string from Dashboard → Connect, since Vercel builds have no IPv6.
//
// The old deployment keeps serving while this runs, so a migration must work with the code
// already live: add tables and columns in one deploy, drop or rename them over two.
const run = (args, failure) => {
  try {
    execFileSync('pnpm', args, { stdio: 'inherit', shell: process.platform === 'win32' })
  } catch {
    console.error(failure)
    process.exit(1)
  }
}

if (process.env.VERCEL_ENV === 'production') {
  const databaseUrl = process.env.SUPABASE_DB_URL || process.env.POSTGRES_URL_NON_POOLING
  if (!databaseUrl) {
    console.error('Set SUPABASE_DB_URL or POSTGRES_URL_NON_POOLING so migrations can run.')
    process.exit(1)
  }
  console.log('Applying Supabase migrations...')
  run(
    ['exec', 'supabase', 'db', 'push', `--remote=${databaseUrl}`, '--yes'],
    'Migrations failed, so the build stopped before deploying.'
  )
} else {
  console.log('Not a production build, so migrations are skipped')
}

console.log('Building Next.js...')
run(['run', 'build:next'], 'Build failed')
