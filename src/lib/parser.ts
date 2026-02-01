import * as XLSX from 'xlsx';

export const KEY_MAPPING: Record<string, string> = {
    "__EMPTY_1": "Vessel Name",
    "__EMPTY_3": "Rank",
    "__EMPTY_4": "Name",
    "__EMPTY_6": "CDC",
    "__EMPTY_8": "From",
    "__EMPTY_9": "To",
    "__EMPTY_10": "Total Days",
    "__EMPTY_11": "Wages/Month",
    "__EMPTY_12": "Leave Wages",
    "__EMPTY_13": "Actual HA",
    "__EMPTY_21": "Transaction Fee",
    "__EMPTY_22": "Total Remittance",
    "__EMPTY_23": "Exchange Rate",
    "__EMPTY_24": "Remittance (MMK)",
    "__EMPTY_25": "Paid Amount",
    "__EMPTY_26": "Account Name",
    "__EMPTY_27": "Account Number",
    "__EMPTY_28": "Date"
};

export function cleanSalaryData(data: Record<string, any>): Record<string, any> {
    const cleaned: Record<string, any> = {};
    Object.entries(data).forEach(([key, value]) => {
        // Skip null/undefined/empty string
        if (value === null || value === undefined || value === '') return;

        // Use mapped key if available, otherwise use original if it looks like a real header (not __EMPTY)
        const newKey = KEY_MAPPING[key] || (key.startsWith('__EMPTY') ? null : key);

        if (newKey) {
            cleaned[newKey] = value;
        }
    });
    return cleaned;
}

export async function parseExcel(buffer: Buffer) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    // Convert to JSON
    const data = XLSX.utils.sheet_to_json(sheet);

    return data;
}
