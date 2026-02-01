import type { App } from 'firebase-admin/app';
import type { Firestore } from 'firebase-admin/firestore';
import type { Auth } from 'firebase-admin/auth';

// Bypass bundler (Turbopack) mangling using eval('require')
// This ensures we load the installed node_module at runtime
const admin = (eval('require') as any)('firebase-admin');

// Prevent multiple initializations in dev hot-reload
export const getFirestore = (): Firestore => {
    if (!admin.apps.length) {
        admin.initializeApp();
    }
    return admin.firestore();
};

export const getAuth = (): Auth => {
    if (!admin.apps.length) {
        admin.initializeApp();
    }
    return admin.auth();
};


