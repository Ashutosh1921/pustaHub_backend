import type { Access } from 'payload'

export const isAstrologer: Access = ({ req: { user } }) => {
  const currentUser = user as any
  return currentUser?.role === 'astrologer'
}
