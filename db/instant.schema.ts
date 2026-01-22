import { i } from '@instantdb/react'

export const schema = i.schema({
  entities: {
    memes: i.entity({
      title: i.string().optional(),
      imageData: i.string(),
      createdBy: i.string().indexed(),
      createdAt: i.number().indexed(),
    }),
    upvotes: i.entity({
      memeId: i.string().indexed(),
      userId: i.string().indexed(),
      createdAt: i.number().indexed(),
    }),
  },
})

export type AppSchema = typeof schema

