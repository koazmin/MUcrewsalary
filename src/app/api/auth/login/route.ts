import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { login } from '@/lib/auth';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { username, password } = body;
        console.log(`Login attempt for username: ${username}`);

        if (!username || !password) {
            console.log('Missing username or password');
            return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
        }

        const user = await db.users.getByUsername(username);

        if (!user || user.password !== password) {
            console.log('Invalid credentials or user not found');
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        // Set session cookie
        await login(user.id);
        console.log(`Login successful for user: ${user.username} (${user.id})`);

        return NextResponse.json({
            success: true,
            user: {
                username: user.username,
                role: user.role,
                name: user.name
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

