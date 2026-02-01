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

async function verifyFrontendCompatibility() {
    console.log('Verifying data structure for WIN AUNG (CDC: 113282)...');

    // Simulate what the API does: db.salary.getByCDC('113282')
    const snapshot = await db.collection('salary_records')
        .where('cdc', '==', '113282')
        .get();

    if (snapshot.empty) {
        console.error('❌ No records found!');
        return;
    }

    const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`✅ Found ${records.length} records.`);

    let issues = 0;
    records.forEach((r, idx) => {
        // Check for 'month' (Used in Sidebar)
        if (!r.month) {
            console.error(`❌ Record ${r.id} is missing 'month' field.`);
            issues++;
        }

        // Check for 'data' (Used in Main View)
        if (!r.data || typeof r.data !== 'object') {
            console.error(`❌ Record ${r.id} is missing 'data' object.`);
            issues++;
        } else {
            // Frontend iterates Object.entries(selectedRecord.data)
            const keys = Object.keys(r.data);
            if (keys.length === 0) {
                console.warn(`⚠️ Record ${r.id} (Month: ${r.month}) has empty data object.`);
            }
        }
    });

    if (issues === 0) {
        console.log('✅ All records have valid structure for Frontend display.');
        console.log('Sample Months for Sidebar:', records.map(r => r.month));

        // Check default selection (Last item)
        const lastRecord = records[records.length - 1];
        console.log('Default Selected Record Month:', lastRecord.month);
        console.log('Default Selected Record Data Keys:', Object.keys(lastRecord.data).join(', '));
    } else {
        console.error(`❌ Found ${issues} issues that might affect display.`);
    }
}

verifyFrontendCompatibility().then(() => process.exit(0)).catch(console.error);
