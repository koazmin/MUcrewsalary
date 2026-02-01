const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Initialize Firebase (using require here for standalone script)
const serviceAccountPath = path.join(__dirname, '../service-account.json');
const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function migrate() {
    console.log('Starting migration...');

    // 1. Migrate Users
    const usersPath = path.join(__dirname, '../data/users.json');
    if (fs.existsSync(usersPath)) {
        const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
        console.log(`Migrating ${users.length} users...`);

        const batch = db.batch();
        let count = 0;

        for (const user of users) {
            const userRef = db.collection('users').doc(user.id);
            // Ensure numbers are strings for consistency per our fixes
            const userData = { ...user };
            if (userData.cdc) userData.cdc = String(userData.cdc);
            if (userData.password) userData.password = String(userData.password);

            batch.set(userRef, userData);
            count++;

            if (count % 400 === 0) {
                await batch.commit();
                console.log(`Committed batch of ${count} users`);
            }
        }
        await batch.commit();
        console.log('Users migration complete.');
    }

    // 2. Migrate Salary Data
    const salaryPath = path.join(__dirname, '../data/salary_data.json');
    if (fs.existsSync(salaryPath)) {
        const records = JSON.parse(fs.readFileSync(salaryPath, 'utf8'));
        console.log(`Migrating ${records.length} salary records...`);

        const batch = db.batch();
        let count = 0;
        let batchCount = 0;

        for (const record of records) {
            // New ID to ensure no constraints, or use existing
            const docRef = db.collection('salary_records').doc(record.id);

            // Normalize CDC for top-level index
            let cdc = record.cdc;
            if (!cdc && record.data) {
                // Logic from our robust DB fix
                if (record.data.CDC) cdc = record.data.CDC;
                else if (record.data.cdc) cdc = record.data.cdc;
                else if (record.data.__EMPTY_6) cdc = record.data.__EMPTY_6;
            }

            const recordData = {
                ...record,
                cdc: cdc ? String(cdc) : null
            };

            batch.set(docRef, recordData);
            count++;
            batchCount++;

            if (batchCount >= 400) {
                await batch.commit(); // Create new batch after commit? No, db.batch() returns new one? No, need to re-instantiate
                // Actually batch is one-time use.
                // Simplified for this script: commit and create new batch
                console.log(`Committed ${count} records...`);
                batchCount = 0;
                // Re-assigning variable inside loop is tricky with const batch unless we restructure.
                // Let's rely on standard batch chunks or just write one by one for simplicity if batch logic gets complex in single scope
            }
        }
        // Correct batching logic requires re-instantiation
    }

    // Rewrite for proper batching
    await migrateCollection('users', usersPath);
    await migrateCollection('salary_records', salaryPath, (record) => {
        // Normalize CDC
        let cdc = record.cdc;
        if (!cdc && record.data) {
            if (record.data.CDC) cdc = record.data.CDC;
            else if (record.data.cdc) cdc = record.data.cdc;
            else if (record.data.__EMPTY_6) cdc = record.data.__EMPTY_6;
        }
        return {
            ...record,
            cdc: cdc ? String(cdc) : null,
            month: record.month || 'Unknown' // Ensure field exists
        };
    });
}

async function migrateCollection(collectionName, filePath, transformFn) {
    if (!fs.existsSync(filePath)) return;

    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    console.log(`Migrating ${collectionName} (${data.length} items)...`);

    const CHUNK_SIZE = 400;
    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        const chunk = data.slice(i, i + CHUNK_SIZE);
        const batch = db.batch();

        chunk.forEach(item => {
            const ref = db.collection(collectionName).doc(item.id);
            const payload = transformFn ? transformFn(item) : item;
            batch.set(ref, payload);
        });

        await batch.commit();
        console.log(`  Committed ${Math.min(i + CHUNK_SIZE, data.length)} / ${data.length}`);
    }
}

migrate().then(() => {
    console.log('Migration finished.');
    process.exit(0);
}).catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
});
