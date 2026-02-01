import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: Request) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { oldPassword, newPassword } = body;

        if (!oldPassword || !newPassword) {
            return NextResponse.json({ error: 'Old and new passwords are required' }, { status: 400 });
        }

        // Re-fetch user from DB to get the current password (session might not have it or it could be stale if we cached it)
        const dbUser = await db.users.getById(user.id);

        if (!dbUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (dbUser.password !== oldPassword) {
            return NextResponse.json({ error: 'Incorrect old password' }, { status: 400 });
        }

        // Update password
        await db.users.update(user.id, { password: newPassword });

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error('Change password error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
