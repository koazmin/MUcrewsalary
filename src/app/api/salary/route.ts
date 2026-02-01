import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { cleanSalaryData } from '@/lib/parser';

export async function GET() {
    const user = await getCurrentUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check for CDC first (primary for this app), then Employee ID
    if (user.role === 'crew') {
        let records: any[] = [];
        if (user.cdc) {
            records = await db.salary.getByCDC(user.cdc);
        }

        // Fallback or merge if needed
        if (records.length === 0 && user.employeeId) {
            records = await db.salary.getByEmployeeId(user.employeeId);
        }

        // Deduplicate by Month & Clean Keys
        const uniqueMonths = new Set();
        const cleanedRecords: any[] = [];

        // Sort by upload date desc first to keep latest version of a month
        records.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

        records.forEach(r => {
            // Trim month just in case
            const monthKey = String(r.month || '').trim();
            if (monthKey && !uniqueMonths.has(monthKey)) {
                uniqueMonths.add(monthKey);
                cleanedRecords.push({
                    ...r,
                    data: cleanSalaryData(r.data || {})
                });
            }
        });

        return NextResponse.json({ records: cleanedRecords });
    }

    // If admin
    return NextResponse.json({ records: [] });
}
