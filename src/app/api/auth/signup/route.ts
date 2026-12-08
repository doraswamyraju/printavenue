import { NextRequest, NextResponse } from 'next/server';
import { registerCustomerUser } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, role } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required.' },
        { status: 400 }
      );
    }

    const user = await registerCustomerUser({
      name,
      email,
      password,
      role: role === 'gig_worker' ? 'gig_worker' : 'customer',
    });

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Registration failed' },
      { status: 400 }
    );
  }
}
