import { NextRequest } from 'next/server'
import { forwardOperatorCall } from '@/lib/bff/operator-proxy'

export async function GET(request: NextRequest) {
  return forwardOperatorCall(request, 'operator/sign-in-apps', 'GET')
}

export async function POST(request: NextRequest) {
  return forwardOperatorCall(request, 'operator/sign-in-apps', 'POST', {
    body: true,
    successStatus: 201,
  })
}
