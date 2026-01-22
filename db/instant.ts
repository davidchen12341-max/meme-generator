'use client'

import { init } from '@instantdb/react'
import { schema } from './instant.schema'

const appId = process.env.NEXT_PUBLIC_INSTANTDB_APP_ID

if (!appId) {
  // Keep this loud so misconfigured env is caught immediately.
  throw new Error('Missing NEXT_PUBLIC_INSTANTDB_APP_ID. Create a .env.local with your InstantDB app id.')
}

export const db = init({
  appId,
  schema,
})

