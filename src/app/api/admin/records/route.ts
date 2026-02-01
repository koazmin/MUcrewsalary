import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db, SalaryRecord } from '@/lib/db';
import { cleanSalaryData } from '@/lib/parser';

export async function GET(request: Request) {
    const user = await getCurrentUser();

    if (!user || user.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');

    if (!month) {
        return NextResponse.json({ error: 'Month is required' }, { status: 400 });
    }

    try {
        const records = await db.salary.getByMonth(month);

        // Clean data for display
        const cleanedRecords = records.map((r: SalaryRecord) => ({
            ...r,
            data: cleanSalaryData(r.data || {})
        }));

        return NextResponse.json({ records: cleanedRecords });
    } catch (error) {
        console.error('Error fetching admin records:', error);
        return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 });
    }
}
