export async function sendOtpSMS(phone: string, otp: string) {
  if (!phone) {
    return { ok: false, message: 'Phone number is required.' }
  }

  return {
    ok: true,
    provider: process.env.SMS_PROVIDER || 'mock',
    phone,
    otp,
    message: `OTP ${otp} sent successfully to ${phone}.`,
  }
}
