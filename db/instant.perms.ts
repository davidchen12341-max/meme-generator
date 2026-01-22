// Optional: keep rules in-repo for reference.
// Note: InstantDB rules are typically configured in the Instant dashboard.

export const instantRules = {
  memes: {
    allow: {
      view: 'true',
      create: 'auth.id != null',
      update: 'auth.id != null && data.createdBy == auth.id',
      delete: 'auth.id != null && data.createdBy == auth.id',
    },
  },
  upvotes: {
    allow: {
      view: 'true',
      create: 'auth.id != null && newData.userId == auth.id',
      delete: 'auth.id != null && data.userId == auth.id',
    },
  },
} as const

