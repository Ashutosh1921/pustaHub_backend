import type { Access } from 'payload'

export const isAdmin: Access = ({ req: { user } }) => {
  const currentUser = user as any
  return currentUser?.role === 'admin'
}
