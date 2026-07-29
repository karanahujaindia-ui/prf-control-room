// Bulk-creates auth users + matching profiles rows from a CSV roster.
//
// Usage:
//   node scripts/create-accounts.mjs scripts/test-roster.csv
//
// Needs two env vars (put them in a .env.local that you NEVER commit or
// ship in the deployed app — this key has full admin access):
//   SUPABASE_URL=https://your-project-ref.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   (Project Settings > API)
//
// CSV columns (header row required): name,email,password,role,department
//   - role must be one of: supervisor, control_room, technician, admin
//   - department is only used for supervisors — leave blank for other roles.
//     Must match a key from src/lib/departments.js (e.g. rm_processing).

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

const url = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in your environment.')
  console.error('Set them in a .env.local (see comment at top of this file) and re-run, e.g.:')
  console.error('  SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-accounts.mjs scripts/test-roster.csv')
  process.exit(1)
}

const csvPath = process.argv[2]
if (!csvPath) {
  console.error('Usage: node scripts/create-accounts.mjs <path-to-roster.csv>')
  process.exit(1)
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

function parseCsv(text) {
  const lines = text.trim().split('\n').filter(Boolean)
  const headers = lines[0].split(',').map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((c) => c.trim())
    const row = {}
    headers.forEach((h, i) => (row[h] = cells[i] || ''))
    return row
  })
}

const VALID_ROLES = ['supervisor', 'control_room', 'technician', 'admin']

async function run() {
  const fullPath = path.resolve(process.cwd(), csvPath)
  const rows = parseCsv(readFileSync(fullPath, 'utf-8'))

  console.log(`Found ${rows.length} people in ${csvPath}\n`)

  for (const row of rows) {
    const { name, email, password, role, department } = row

    if (!name || !email || !password || !role) {
      console.log(`SKIP — missing required field: ${JSON.stringify(row)}`)
      continue
    }
    if (!VALID_ROLES.includes(role)) {
      console.log(`SKIP ${email} — invalid role "${role}", must be one of ${VALID_ROLES.join(', ')}`)
      continue
    }

    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true
    })

    let userId
    if (createErr) {
      if (createErr.message?.toLowerCase().includes('already been registered')) {
        // Already exists — look them up so we can still (re)write their profile.
        const { data: list } = await supabase.auth.admin.listUsers()
        const existing = list?.users?.find((u) => u.email === email)
        if (!existing) {
          console.log(`FAIL ${email} — already registered but couldn't look up their id`)
          continue
        }
        userId = existing.id
        console.log(`EXISTS ${email} — reusing existing auth user`)
      } else {
        console.log(`FAIL ${email} — ${createErr.message}`)
        continue
      }
    } else {
      userId = created.user.id
      console.log(`CREATED ${email}`)
    }

    const { error: profileErr } = await supabase.from('profiles').upsert({
      id: userId,
      full_name: name,
      role,
      department: department || null
    })

    if (profileErr) {
      console.log(`  profile FAILED for ${email} — ${profileErr.message}`)
    } else {
      console.log(`  profile OK — ${role}${department ? ` / ${department}` : ''}`)
    }
  }

  console.log('\nDone.')
}

run()
