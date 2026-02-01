import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const COOKIE_NAME = '__session';

export function middleware(request: NextRequest) {
    const session = request.cookies.get(COOKIE_NAME);
    console.log(`Middleware: Checking session cookie. Value: ${session?.value}, Path: ${request.nextUrl.pathname}`);

    // If not logged in and trying to access protected routes
    if (!session && (request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname.startsWith('/crew'))) {
        console.log('Middleware: Redirecting to login (no session)');
        return NextResponse.redirect(new URL('/login', request.url));
    }

    // If logged in and trying to access login page
    if (session && request.nextUrl.pathname.startsWith('/login')) {
        console.log('Middleware: Redirecting to crew (session exists)');
        return NextResponse.redirect(new URL('/crew', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
