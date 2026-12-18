import { NextRequest, NextResponse } from 'next/server'
import { forwardOperatorCall, isValidId } from '@/lib/bff/operator-proxy'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ appId: string }> }
) {
  const { appId } = await params
  if (!isValidId(appId))
    return NextResponse.json({ error: 'Invalid app id' }, { status: 400 })
  return forwardOperatorCall(
    request,
    `operator/sign-in-apps/${appId}/enabled`,
    'PUT',
    { body: true }
  )
}
