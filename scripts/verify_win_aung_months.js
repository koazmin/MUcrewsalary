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

async function checkMonths() {
    console.log('Querying for WIN AUNG (CDC: 113282)...');
    const snapshot = await db.collection('salary_records')
        .where('cdc', '==', '113282')
        .get();

    if (snapshot.empty) {
        console.log('No records found.');
        return;
    }

    console.log(`Found ${snapshot.size} records.`);
    const months = snapshot.docs.map(doc => doc.data().month);
    console.log('Available Months:', months);

    // Check for duplicates or specific data
    const uniqueMonths = [...new Set(months)];
    console.log('Unique Months:', uniqueMonths);
}

checkMonths().then(() => process.exit(0)).catch(console.error);
