import { NextRequest, NextResponse } from 'next/server'
import { forwardOperatorCall, isValidId } from '@/lib/bff/operator-proxy'

type Params = { params: Promise<{ appId: string }> }

export async function PUT(request: NextRequest, { params }: Params) {
  const { appId } = await params
  if (!isValidId(appId))
    return NextResponse.json({ error: 'Invalid app id' }, { status: 400 })
  return forwardOperatorCall(request, `operator/sign-in-apps/${appId}`, 'PUT', {
    body: true,
  })
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { appId } = await params
  if (!isValidId(appId))
    return NextResponse.json({ error: 'Invalid app id' }, { status: 400 })
  return forwardOperatorCall(
    request,
    `operator/sign-in-apps/${appId}`,
    'DELETE'
  )
}
