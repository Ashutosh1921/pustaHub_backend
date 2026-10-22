import type { Access } from 'payload'

export const isPurchasedOwner: Access = async ({ req: { user } }) => {
  const currentUser = user as any

  if (!currentUser) return false
  if (currentUser.role === 'admin' || currentUser.role === 'astrologer') return true

  return { id: { equals: currentUser.id } }
}
