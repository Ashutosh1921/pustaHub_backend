import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Books } from './collections/Books'
import { Bundles } from './collections/Bundles'
import { Kundlis } from './collections/Kundlis'
import { Media } from './collections/Media'
import { MilanReports } from './collections/MilanReports'
import { Orders } from './collections/Orders'
import { ProtectedMedia } from './collections/ProtectedMedia'
import { ReadingProgress } from './collections/ReadingProgress'
import { UserLibrary } from './collections/UserLibrary'
import { Users } from './collections/Users'
import { AppInfo } from './globals/AppInfo'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: '- PustakHub Astrologer Portal',
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Books, Bundles, Kundlis, MilanReports, Orders, ReadingProgress, UserLibrary, Media, ProtectedMedia],
  globals: [AppInfo],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || 'YOUR_SECRET_KEY',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || process.env.DATABASE_URI || 'mongodb://127.0.0.1:27017/pustakhub',
  }),
  sharp,
  plugins: [
    s3Storage({
      collections: {
        media: true,
        'protected-media': true,
      },
      bucket: process.env.AWS_S3_BUCKET || 'skillastro2-110936968362-ap-south-1-an',
      clientUploads: true,
      config: {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
        },
        region: process.env.AWS_REGION || 'ap-south-1',
      },
    }),
  ],
})
