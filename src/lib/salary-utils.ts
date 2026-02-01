export interface SalaryData {
    period: {
        from?: string | number;
        to?: string | number;
        totalDays?: string | number;
    };
    earnings: Record<string, any>;
    deductions: Record<string, any>;
    summary: Record<string, any>;
    metadata: Record<string, any>;
    netRemittance: number;
    currency: string;
}

// Keys that should be considered "Earnings" per user request
const EARNING_KEYS = [
    'Leave Pay Return',
    'Bonus',
    'PDE',
    'ViSA',
    'Wages/Month' // wages is the base for Actual HA but usually displayed or part of earnings context
];

// Keys that should be considered "Deductions" per user request
const DEDUCTION_KEYS = [
    'Pay Onboard',
    'DP Fees',
    'Deduction',
    'Leavepay/Month' // Used in Actual HA calculation, conceptually a deduction from wages
];

// Keys strictly for metadata
const METADATA_KEYS_STRICT = [
    'Name', 'Rank', 'Vessel Name', 'Account Number', 'Account Name',
    'Bank Name', 'Swift Code', 'Employee ID', 'CDC', 'Passport',
    'Date of Birth', 'Nationality', 'Joining Date', 'Month', 'Year'
];

export function formatValue(key: string, value: any): string {
    if (value === null || value === undefined) return '-';

    if (METADATA_KEYS_STRICT.some(k => key.includes(k))) return String(value);

    // Date logic
    if (['From', 'To', 'Date', 'Joining Date', 'Remittance Date'].includes(key)) {
        if (typeof value === 'number') {
            const date = new Date(Math.round((value - 25569) * 86400 * 1000));
            return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        }
        const date = new Date(value);
        if (!isNaN(date.getTime()) && String(value).length > 4) {
            return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        }
        return String(value);
    }

    if (typeof value === 'number') {
        if (key === 'Exchange Rate') return value.toLocaleString('en-US') + ' MMK';
        if (key.includes('MMK') || key === 'Paid Amount' || key === 'Remittance') {
            return value.toLocaleString('en-US') + ' MMK';
        }
        if (key === 'Total Days') return String(value);
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
    }
    return String(value);
}

export function categorizeSalaryData(data: Record<string, any>): SalaryData {
    const result: SalaryData = {
        period: {},
        earnings: {},
        deductions: {},
        summary: {},
        metadata: {},
        netRemittance: 0,
        currency: 'USD'
    };

    const getVal = (k: string) => Number(data[k] || 0);

    // --- Period Section ---
    if (data['From']) result.period.from = data['From'];
    if (data['To']) result.period.to = data['To'];
    if (data['Total Days']) result.period.totalDays = data['Total Days'];

    // --- Specific Calculations & Values ---
    const wages = getVal('Wages/Month');
    const leavePayReturn = getVal('Leave Pay Return') || getVal('Leave Pay Refurn');
    const bonus = getVal('Bonus') || getVal('BONUS');
    const pde = getVal('PDE');
    const visa = getVal('ViSA') || getVal('VISA');

    const leavePayMonth = getVal('Leavepay/Month');
    const payOnboard = Math.abs(getVal('Pay Onboard'));
    const dpFees = Math.abs(getVal('DP Fees'));
    const deduction = Math.abs(getVal('Deduction'));

    // Summary Fields
    // Total Remittance in USD
    // Formula: Actual HA - (Deductions) + (Earnings) - Fees
    // But user just asks to "Show" it. We can calculate `netRemittance` for the Hero,
    // AND put it in Summary as "Total Remittance (USD)".
    // Let's re-calculate to be safe or use 'Total Remittance' from sheet if trustworthy.
    // User formula was specific so let's stick to calculation for NetRemittance.

    let actualHA = getVal('Actual HA');
    if (!data['Actual HA']) actualHA = wages - Math.abs(leavePayMonth);

    const bankFees = Math.abs(getVal('Bank Transaction Fees') || getVal('Bank Transcation Fees'));

    const calculatedUSDRemittance = actualHA - (payOnboard + dpFees + deduction) + (leavePayReturn + bonus + pde + visa) - bankFees;
    result.netRemittance = calculatedUSDRemittance;

    // Exchange Rate
    const exchangeRate = getVal('Exchange Rate');

    // Total Remittance in MMK (Paid Amount or Remittance from sheet)
    // Usually 'Paid Amount' is the final MMK.
    const remittanceMMK = getVal('Paid Amount') || getVal('Remittance');

    // --- Categorization for UI ---

    // Earnings
    if (data['Wages/Month']) result.earnings['Wages/Month'] = wages;
    if (leavePayReturn) result.earnings['Leave Pay Return'] = leavePayReturn;
    if (bonus) result.earnings['Bonus'] = bonus;
    if (pde) result.earnings['PDE'] = pde;
    if (visa) result.earnings['ViSA'] = visa;

    // Deductions
    if (data['Leavepay/Month']) result.deductions['Leavepay/Month'] = data['Leavepay/Month']; // Keep original sign? usually visualized as pos in list with header "Deductions"
    if (payOnboard) result.deductions['Pay Onboard'] = payOnboard;
    if (dpFees) result.deductions['DP Fees'] = dpFees;
    if (deduction) result.deductions['Deduction'] = deduction;
    if (bankFees) result.deductions['Bank Transaction Fees'] = bankFees; // Bank fees are also a deduction

    // Summary
    result.summary['Actual HA'] = actualHA; // Add Actual HA to summary
    result.summary['Total Remittance (USD)'] = calculatedUSDRemittance;
    if (exchangeRate) result.summary['Exchange Rate'] = exchangeRate;
    if (remittanceMMK) result.summary['Total Remittance (MMK)'] = remittanceMMK;


    // Metadata & Others
    // Add leftover metadata
    for (const [key, value] of Object.entries(data)) {
        if (key === 'id' || key.startsWith('_')) continue;

        // Skip keys we already handled explicitly in period, earnings, deductions, or summary
        if (['From', 'To', 'Total Days', 'Wages/Month', 'Leave Pay Return', 'Leave Pay Refurn', 'Bonus', 'BONUS', 'PDE', 'ViSA', 'VISA',
            'Leavepay/Month', 'Pay Onboard', 'DP Fees', 'Deduction', 'Actual HA', 'Exchange Rate', 'Paid Amount', 'Remittance',
            'Bank Transaction Fees', 'Bank Transcation Fees'].includes(key)) continue;

        if (METADATA_KEYS_STRICT.some(k => key.includes(k))) {
            result.metadata[key] = value;
        }
        // No else if for other numeric/string values, as they are not explicitly requested for summary/metadata if not strict.
        // The original code had `else if (typeof value === 'number') { result.summary[key] = value; } else { result.metadata[key] = value; }`
        // The instruction implies strict categorization, so only METADATA_KEYS_STRICT should go to metadata.
        // Other unhandled keys are implicitly ignored for categorization.
    }

    return result;
}
