const admin = require('firebase-admin');
const path = require('path');

const serviceAccountPath = path.join(__dirname, '../service-account.json');
const serviceAccount = require(serviceAccountPath);

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}
const db = admin.firestore();

async function debugStats() {
    console.log('Debugging Admin Stats...');

    try {
        // 1. Count Users
        console.log('Counting users...');
        const usersRef = db.collection('users').where('role', '==', 'crew');
        // Try count() aggregation
        try {
            const countSnap = await usersRef.count().get();
            console.log('Count Aggregation Result:', countSnap.data().count);
        } catch (e) {
            console.error('Count Aggregation Failed:', e.message);
            // Fallback manual count
            const snap = await usersRef.get();
            console.log('Manual Count Result:', snap.size);
        }

        // 2. Count Records & Months
        console.log('Fetching salary records...');
        const salarySnap = await db.collection('salary_records').select('month').get();
        console.log(`Total Salary Records: ${salarySnap.size}`);

        const months = new Set();
        salarySnap.forEach(doc => {
            const m = doc.data().month;
            if (m) months.add(m);
        });
        console.log('Unique Months:', Array.from(months).sort());

    } catch (error) {
        console.error('General Error:', error);
    }
}

debugStats().then(() => process.exit(0));
