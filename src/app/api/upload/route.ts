import { NextResponse } from 'next/server';
import { parseExcel } from '@/lib/parser';
import { db } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;
        const action = formData.get('action');

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const data = await parseExcel(buffer);

        if (action === 'parse') {
            return NextResponse.json({ success: true, data });
        }

        if (action === 'save') {
            // Transform data to ensure it matches our schema
            // We assume the excel has an 'employeeId' column or similar.
            // For this demo, we'll try to find a matching user by employeeId.

            const salaryRecords = data.map((row: any) => ({
                id: uuidv4(),
                month: row['Month'] || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                employeeId: row['Employee ID'] || row['employeeId'] || 'UNKNOWN',
                cdc: row['CDC'] || 'UNKNOWN',
                uploadedAt: new Date().toISOString(),
                data: row
            }));

            await db.salary.addBatch(salaryRecords);
            return NextResponse.json({ success: true, count: salaryRecords.length });
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

    } catch (error) {
        console.error('Upload error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
