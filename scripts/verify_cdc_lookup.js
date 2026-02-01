const fs = require('fs');
const path = require('path');

const salaryDataPath = path.join(__dirname, '../data/salary_data.json');
const salaryData = JSON.parse(fs.readFileSync(salaryDataPath, 'utf8'));

const targetCDC = "113282"; // WIN AUNG
console.log(`Searching for CDC: ${targetCDC}`);

const records = salaryData.filter((r) => {
    const searchCDC = String(targetCDC);

    // Logic from db.ts
    // Check top-level
    if (r.cdc && String(r.cdc) === searchCDC) return true;

    if (r.data) {
        // Check standard data key
        if ((r.data.CDC || r.data.cdc) && String(r.data.CDC || r.data.cdc) === searchCDC) return true;
        // Check legacy excel key (column 6 often is CDC based on inspection)
        if (r.data.__EMPTY_6 && String(r.data.__EMPTY_6) === searchCDC) return true;
    }
    return false;
});

console.log(`Found ${records.length} records.`);
if (records.length > 0) {
    console.log('Sample record IDs:', records.map(r => r.id).slice(0, 3));
} else {
    console.log('No records found!');
}
