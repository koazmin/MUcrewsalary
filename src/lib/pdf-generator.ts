import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SalaryData, formatValue } from './salary-utils';

export const generatePayslipPDF = async (salaryData: SalaryData) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Helper to center text
    const centerText = (text: string, y: number, fontSize: number = 10, isBold: boolean = false) => {
        doc.setFontSize(fontSize);
        doc.setFont('helvetica', isBold ? 'bold' : 'normal');
        const textWidth = doc.getTextWidth(text);
        doc.text(text, (pageWidth - textWidth) / 2, y);
    };

    // Load Logo
    const logoUrl = '/company-logo.jpg';
    try {
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
        });

        // Add Logo (Centered at top)
        const imgWidth = 40;
        const imgHeight = 15; // Approximate aspect ratio
        const x = (pageWidth - imgWidth) / 2;
        doc.addImage(img, 'JPEG', x, 10, imgWidth, imgHeight);

    } catch (e) {
        console.error("Failed to load logo", e);
        // Fallback text if logo fails
        centerText('Mahar Unity', 20, 18, true);
    }

    let yPos = 35;

    // Header Info
    centerText('CREW PAYSLIP', yPos, 16, true);
    yPos += 10;

    centerText(`Period: ${salaryData.period.from || ''} - ${salaryData.period.to || ''}`, yPos, 10);
    yPos += 10;

    // Crew Details Grid
    const details = [
        ['Name:', salaryData.metadata['Name'] || '-', 'Rank:', salaryData.metadata['Rank'] || '-'],
        ['Vessel:', salaryData.metadata['Vessel'] || '-', 'CDC No:', salaryData.metadata['CDC No'] || '-']
    ];

    autoTable(doc, {
        startY: yPos,
        head: [],
        body: details,
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: 1 },
        columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 30 },
            1: { cellWidth: 60 },
            2: { fontStyle: 'bold', cellWidth: 30 },
            3: { cellWidth: 60 }
        },
        margin: { left: 15 } // Approximate centering
    });

    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 10;

    // Earnings Table
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Earnings', 14, yPos);
    yPos += 5;

    const earningsRows = Object.entries(salaryData.earnings).map(([key, value]) => [key, formatValue(key, value as number)]);
    const totalEarnings = Object.values(salaryData.earnings).reduce((a, b) => Number(a) + Number(b), 0);
    earningsRows.push(['Total Earnings', formatValue('Total Earnings', totalEarnings)]);

    autoTable(doc, {
        startY: yPos,
        head: [['Description', 'Amount (USD)']],
        body: earningsRows,
        theme: 'striped',
        headStyles: { fillColor: [41, 128, 185] }, // Blue header
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { cellWidth: 50, halign: 'right' }
        },
        didParseCell: function (data) {
            if (data.row.index === earningsRows.length - 1) {
                data.cell.styles.fontStyle = 'bold';
            }
        }
    });

    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 10;

    // Deductions Table
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Deductions', 14, yPos);
    yPos += 5;

    const deductionRows = Object.entries(salaryData.deductions).map(([key, value]) => [key, formatValue(key, value as number)]);
    const totalDeductions = Object.values(salaryData.deductions).reduce((a, b) => Number(a) + Number(b), 0);
    deductionRows.push(['Total Deductions', formatValue('Total Deductions', totalDeductions)]);

    autoTable(doc, {
        startY: yPos,
        head: [['Description', 'Amount (USD)']],
        body: deductionRows,
        theme: 'striped',
        headStyles: { fillColor: [192, 57, 43] }, // Red header
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { cellWidth: 50, halign: 'right' }
        },
        didParseCell: function (data) {
            if (data.row.index === deductionRows.length - 1) {
                data.cell.styles.fontStyle = 'bold';
            }
        }
    });

    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 15;

    // Summary / Net Pay
    doc.setFillColor(240, 240, 240);
    doc.rect(14, yPos, pageWidth - 28, 25, 'F');

    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Net Remittance:', 20, yPos + 10);

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(formatValue('Net Remittance', salaryData.netRemittance), pageWidth - 20, yPos + 10, { align: 'right' });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    if (salaryData.summary['Exchange Rate']) {
        doc.text(`Exchange Rate: ${salaryData.summary['Exchange Rate']}`, 20, yPos + 20);
    }
    if (salaryData.summary['Total Remittance (MMK)']) {
        doc.text(`Equivalent: ${formatValue('Total Remittance (MMK)', salaryData.summary['Total Remittance (MMK)'])}`, pageWidth - 20, yPos + 20, { align: 'right' });
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('Genereted by Mahar Unity Crew Salary System', pageWidth / 2, doc.internal.pageSize.height - 10, { align: 'center' });

    // Save
    // Clean filename
    const safeName = (salaryData.metadata['Name'] || 'Crew').replace(/[^a-z0-9]/gi, '_');
    const safeDate = String(salaryData.period.to || '').replace(/[^a-z0-9]/gi, '-');
    doc.save(`Payslip_${safeName}_${safeDate}.pdf`);
};
