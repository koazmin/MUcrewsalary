import { cookies } from 'next/headers';
import { db, User } from './db';

export const COOKIE_NAME = '__session';

export async function getCurrentUser(): Promise<User | null> {
    const cookieStore = await cookies();
    const sessionValue = cookieStore.get(COOKIE_NAME)?.value;

    if (!sessionValue) {
        return null;
    }

    // In a real app, this would be a JWT verification.
    // For this demo, we'll assume the cookie holds the userId.
    // We'll trust it (DO NOT DO THIS IN PRODUCTION).
    try {
        const user = await db.users.getById(sessionValue);
        return user || null;
    } catch (e) {
        return null;
    }
}

export async function login(userId: string) {
    const cookieStore = await cookies();
    // Set cookie for 7 days
    cookieStore.set(COOKIE_NAME, userId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
    });
}

export async function logout() {
    const cookieStore = await cookies();
    cookieStore.delete(COOKIE_NAME);
}
