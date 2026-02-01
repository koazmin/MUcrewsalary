const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const salaryDataPath = path.join(__dirname, '../data/salary_data.json');
const usersPath = path.join(__dirname, '../data/users.json');

// Read files
const salaryData = JSON.parse(fs.readFileSync(salaryDataPath, 'utf8'));
let users = [];
try {
  users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
} catch (error) {
  console.log('No existing users found or error reading users.json, starting fresh.');
}

const newUsers = [];
const processedCDCs = new Set(users.map(u => String(u.cdc || '')));

salaryData.forEach(entry => {
  let name, cdc;

  // Handle different data formats
  if (entry.data) {
    // Format 1: Explicit keys (seen in later entries)
    if (entry.dataCdc || entry.data.CDC) {
        cdc = entry.data.CDC || entry.dataCdc;
        name = entry.data.Name || entry.data.NAME;
    }
    // Format 2: __EMPTY keys (seen in first entries)
    else if (entry.data.__EMPTY_4 && entry.data.__EMPTY_6) {
       // Check if keys match expected structure effectively or strict check
       // Looking at file: __EMPTY_4 is NAME, __EMPTY_6 is CDC
       // Double check content values to avoid headers
       const potName = entry.data.__EMPTY_4;
       const potCDC = entry.data.__EMPTY_6;
       
       if (potName !== 'NAME' && potCDC !== 'CDC') {
           name = potName;
           cdc = potCDC;
       }
    }
  }
  
  // If we found a valid name and CDC
  if (name && cdc) {
    // Clean up
    name = String(name).trim();
    cdc = String(cdc).trim();
    
    if (name && cdc && !processedCDCs.has(cdc)) {
      
      // Check if username/name already exists in users to avoid dupes if cdc missing in users
      // But requirement says username is name.
      const existingUser = users.find(u => u.username === name);
      
      if (!existingUser) {
          const newUser = {
            id: crypto.randomUUID(),
            username: name,
            password: cdc,
            role: 'crew',
            name: name,
            cdc: cdc
          };
          users.push(newUser);
          newUsers.push(newUser);
          processedCDCs.add(cdc);
      }
    }
  }
});

fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));

console.log(`Processed ${salaryData.length} salary records.`);
console.log(`Added ${newUsers.length} new users.`);
if (newUsers.length > 0) {
    console.log('Sample new user:', newUsers[0]);
}
