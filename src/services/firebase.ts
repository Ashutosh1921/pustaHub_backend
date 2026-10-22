type PushNotificationPayload = {
  fcmToken: string
  title: string
  body: string
  data?: Record<string, string>
}

export async function sendPushNotification({
  fcmToken,
  title,
  body,
  data,
}: PushNotificationPayload) {
  const projectId = process.env.FIREBASE_PROJECT_ID

  if (!projectId || !fcmToken) {
    return {
      ok: false,
      message: 'Firebase configuration is incomplete or no FCM token has been registered.',
    }
  }

  const accessToken = process.env.FIREBASE_ACCESS_TOKEN || 'mock-fcm-token'

  const response = await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      message: {
        token: fcmToken,
        notification: {
          title,
          body,
        },
        data: data ?? {},
      },
    }),
  })

  const payload = await response.json().catch(() => ({}))

  return {
    ok: response.ok,
    status: response.status,
    payload,
  }
}
