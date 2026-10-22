import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export async function generateSignedUrl(fileKey: string, expiresIn = 300) {
  if (typeof fileKey === 'string' && (fileKey.startsWith('http://') || fileKey.startsWith('https://'))) {
    return fileKey
  }

  const bucket = process.env.AWS_S3_BUCKET || process.env.S3_BUCKET || 'pustakhub-protected-pdfs'
  const region = process.env.AWS_REGION || process.env.S3_REGION || 'us-east-1'
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY

  if (!accessKeyId || !secretAccessKey) {
    throw new Error('AWS credentials are missing. Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.')
  }

  const client = new S3Client({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  })

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: fileKey,
  })

  return getSignedUrl(client, command, { expiresIn })
}
