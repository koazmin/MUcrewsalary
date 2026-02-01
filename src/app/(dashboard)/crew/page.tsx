'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Calendar, Download, Wallet, MinusCircle, FileText, History, ChevronDown } from 'lucide-react';
import styles from './crew.module.css';
import { categorizeSalaryData, formatValue, SalaryData } from '@/lib/salary-utils';
import { Accordion } from '@/components/ui/Accordion';
import { generatePayslipPDF } from '@/lib/pdf-generator';

interface SalaryRecord {
    id: string;
    month: string;
    data: Record<string, string | number | null>;
    createdAt: string;
}

export default function CrewDashboard() {
    const router = useRouter();
    const [records, setRecords] = useState<SalaryRecord[]>([]);
    const [selectedRecordRaw, setSelectedRecordRaw] = useState<SalaryRecord | null>(null);
    const [salaryData, setSalaryData] = useState<SalaryData | null>(null);
    const [loading, setLoading] = useState(true);
    const [showHistory, setShowHistory] = useState(false);

    // Password Change State
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
    const [passwordStatus, setPasswordStatus] = useState<{ type: 'error' | 'success', message: string } | null>(null);
    const [changingPassword, setChangingPassword] = useState(false);

    useEffect(() => {
        fetch('/api/salary')
            .then(res => res.json())
            .then(data => {
                if (data.records && data.records.length > 0) {
                    setRecords(data.records);
                    // Default to latest
                    const latest = data.records[data.records.length - 1];
                    setSelectedRecordRaw(latest);
                    setSalaryData(categorizeSalaryData(latest.data));
                }
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    const handleSelectMonth = (record: SalaryRecord) => {
        setSelectedRecordRaw(record);
        setSalaryData(categorizeSalaryData(record.data));
        setShowHistory(false);
    };

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
    };

    const handleChangePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPasswordStatus(null);

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordStatus({ type: 'error', message: 'New passwords do not match' });
            return;
        }

        if (passwordForm.newPassword.length < 6) {
            setPasswordStatus({ type: 'error', message: 'Password must be at least 6 characters' });
            return;
        }

        setChangingPassword(true);

        try {
            const res = await fetch('/api/auth/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    oldPassword: passwordForm.oldPassword,
                    newPassword: passwordForm.newPassword
                })
            });

            const data = await res.json();

            if (!res.ok) {
                setPasswordStatus({ type: 'error', message: data.error || 'Failed to change password' });
            } else {
                setPasswordStatus({ type: 'success', message: 'Password changed successfully' });
                setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
                setTimeout(() => {
                    setShowChangePassword(false);
                    setPasswordStatus(null);
                }, 1500);
            }
        } catch (err) {
            setPasswordStatus({ type: 'error', message: 'An error occurred' });
        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center text-white">Loading...</div>;
    }

    if (!selectedRecordRaw || !salaryData) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-white gap-4">
                <p className="text-[hsl(var(--text-secondary))]">No salary records found.</p>
                <button onClick={handleLogout} className="text-sm underline text-[hsl(var(--primary))]">
                    Logout
                </button>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className="flex flex-col">
                    <span className="text-[hsl(var(--text-secondary))] text-xs uppercase tracking-wider mb-1">Good Afternoon,</span>
                    <h1 className="text-xl font-bold text-white">{salaryData.metadata['Name'] || 'Crew Member'}</h1>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setShowChangePassword(true)}
                        className="text-xs text-[hsl(var(--primary))] hover:underline"
                    >
                        Change Password
                    </button>
                    <div className={styles.avatar}>
                        {(salaryData.metadata['Name'] || 'C').charAt(0)}
                    </div>
                </div>
            </header>

            {/* Main Card */}
            <main className={styles.mainCard}>
                {/* Top Section: Month Selector & Status */}
                <div className="flex justify-between items-start mb-8 relative z-20">
                    <div className="relative">
                        <div className="flex items-center gap-2 bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border))] rounded-lg px-3 py-2">
                            <Calendar size={16} className="text-[hsl(var(--text-secondary))]" />
                            <select
                                value={selectedRecordRaw.id}
                                onChange={(e) => {
                                    const record = records.find(r => r.id === e.target.value);
                                    if (record) handleSelectMonth(record);
                                }}
                                className="bg-transparent text-white text-sm focus:outline-none cursor-pointer appearance-none min-w-[120px]"
                            >
                                {records.map(rec => (
                                    <option key={rec.id} value={rec.id} className="bg-[hsl(var(--bg-secondary))] text-white">
                                        {rec.month}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={16} className="text-[hsl(var(--text-secondary))]" />
                        </div>
                    </div>
                    <span className="text-[hsl(var(--primary))] text-sm font-medium bg-[hsla(var(--primary),0.1)] px-3 py-1 rounded-full border border-[hsla(var(--primary),0.2)]">
                        Paid
                    </span>
                </div >

                {/* Hero: Net Pay */}
                < div className="text-center mb-10" >
                    <p className="text-[hsl(var(--text-secondary))] text-sm mb-2">Net Remittance</p>
                    <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight mb-4">
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(salaryData.netRemittance)}
                    </h2>

                    <div className="flex items-center justify-center gap-6 text-sm">
                        <div className="flex items-center gap-2 text-[#4ade80]">
                            <Wallet size={16} />
                            <span>
                                Total Earnings <br />
                                <span className="font-semibold text-white">
                                    {formatValue('Total Earnings', Object.values(salaryData.earnings).reduce((a, b) => Number(a) + Number(b), 0))}
                                </span>
                            </span>
                        </div>
                        <div className="flex items-center gap-2 text-[#f87171]">
                            <MinusCircle size={16} />
                            <span>
                                Total Deductions <br />
                                <span className="font-semibold text-white">
                                    {formatValue('Total Deductions', Object.values(salaryData.deductions).reduce((a, b) => Number(a) + Number(b), 0))}
                                </span>
                            </span>
                        </div>
                    </div>
                </div >

                {/* Actions */}
                < div className="flex gap-4 mb-8" >

                    <button
                        onClick={() => salaryData && generatePayslipPDF(salaryData)}
                        className="flex-1 py-3 px-4 rounded-xl border border-[hsl(var(--primary))] text-[hsl(var(--primary))] bg-[hsla(var(--primary),0.1)] text-sm font-medium hover:bg-[hsla(var(--primary),0.15)] transition-colors flex items-center justify-center gap-2"
                    >
                        <Download size={16} />
                        Download Payslip (PDF)
                    </button>
                </div >

                {/* Period Statistics */}
                < div className="grid grid-cols-3 gap-4 mb-8" >
                    <div className="bg-[hsl(var(--bg-secondary))] p-4 rounded-xl border border-[hsl(var(--border))] text-center">
                        <p className="text-[hsl(var(--text-secondary))] text-xs uppercase tracking-wider mb-1">From</p>
                        <p className="font-semibold text-white">{formatValue('From', salaryData.period.from || '-')}</p>
                    </div>
                    <div className="bg-[hsl(var(--bg-secondary))] p-4 rounded-xl border border-[hsl(var(--border))] text-center">
                        <p className="text-[hsl(var(--text-secondary))] text-xs uppercase tracking-wider mb-1">To</p>
                        <p className="font-semibold text-white">{formatValue('To', salaryData.period.to || '-')}</p>
                    </div>
                    <div className="bg-[hsl(var(--bg-secondary))] p-4 rounded-xl border border-[hsl(var(--border))] text-center">
                        <p className="text-[hsl(var(--text-secondary))] text-xs uppercase tracking-wider mb-1">Total Days</p>
                        <p className="font-semibold text-white">{formatValue('Total Days', salaryData.period.totalDays || '-')}</p>
                    </div>
                </div >

                {/* Accordions */}
                < div className="flex flex-col gap-4" >
                    <Accordion
                        title="Earnings"
                        defaultOpen={true}
                        icon={<Wallet size={20} />}
                    >
                        <div className={styles.listGrid}>
                            {/* Explicit Order for Earnings */}
                            {['Wages/Month', 'Leave Pay Return', 'Bonus', 'PDE', 'ViSA', 'VISA'].map(key => {
                                const val = salaryData.earnings[key];
                                if (val !== undefined) {
                                    return (
                                        <div key={key} className={styles.listItem}>
                                            <span className={styles.listLabel}>{key === 'VISA' ? 'ViSA' : key}</span>
                                            <span className={styles.listValue}>{formatValue(key, val)}</span>
                                        </div>
                                    );
                                }
                                return null;
                            })}
                        </div>
                    </Accordion>

                    <Accordion
                        title="Deductions"
                        defaultOpen={true}
                        icon={<MinusCircle size={20} className="text-[#f87171]" />}
                    >
                        <div className={styles.listGrid}>
                            {/* Explicit Order for Deductions */}
                            {['Leavepay/Month', 'Pay Onboard', 'DP Fees', 'Deduction', 'Bank Transaction Fees'].map(key => {
                                const val = salaryData.deductions[key];
                                if (val !== undefined) {
                                    return (
                                        <div key={key} className={styles.listItem}>
                                            <span className={styles.listLabel}>{key}</span>
                                            <span className={styles.listValue}>{formatValue(key, val)}</span>
                                        </div>
                                    );
                                }
                                return null;
                            })}
                        </div>
                    </Accordion>

                    <Accordion
                        title="Summary"
                        defaultOpen={true}
                        icon={<FileText size={20} />}
                    >
                        <div className={styles.listGrid}>
                            {/* Specific Summary Fields */}
                            <div className={styles.listItem}>
                                <span className={styles.listLabel}>Total Remittance (USD)</span>
                                <span className={styles.listValue}>{formatValue('Total Remittance (USD)', salaryData.summary['Total Remittance (USD)'])}</span>
                            </div>
                            <div className={styles.listItem}>
                                <span className={styles.listLabel}>Exchange Rate</span>
                                <span className={styles.listValue}>{formatValue('Exchange Rate', salaryData.summary['Exchange Rate'])}</span>
                            </div>
                            <div className={styles.listItem}>
                                <span className={styles.listLabel}>Total Remittance (MMK)</span>
                                <span className={styles.listValue}>{formatValue('Total Remittance (MMK)', salaryData.summary['Total Remittance (MMK)'])}</span>
                            </div>
                            {/* Display Actual HA as reference if needed, or other summary items not explicitly requested? 
                                 User said "Summary: Total Remittance USD, Exchange Rate, Total Remittance MMK". 
                                 So we stick to that.
                             */}
                        </div>
                    </Accordion>
                </div >

                <div className="mt-8 pt-8 border-t border-[hsl(var(--border))] text-center">
                    <button onClick={handleLogout} className="text-sm text-[hsl(var(--text-secondary))] hover:text-white transition-colors">
                        Sign Out
                    </button>
                </div>
            </main >

            {/* Change Password Modal */}
            {
                showChangePassword && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <div className="bg-[hsl(var(--bg-secondary))] border border-[hsl(var(--border))] rounded-2xl w-full max-w-md p-6 shadow-2xl">
                            <h3 className="text-xl font-bold text-white mb-4">Change Password</h3>

                            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm text-[hsl(var(--text-secondary))] mb-1">Old Password</label>
                                    <input
                                        type="password"
                                        required
                                        className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[hsl(var(--primary))]"
                                        value={passwordForm.oldPassword}
                                        onChange={e => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-[hsl(var(--text-secondary))] mb-1">New Password</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[hsl(var(--primary))]"
                                        value={passwordForm.newPassword}
                                        onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-[hsl(var(--text-secondary))] mb-1">Confirm New Password</label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        className="w-full bg-[hsl(var(--bg-primary))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[hsl(var(--primary))]"
                                        value={passwordForm.confirmPassword}
                                        onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                    />
                                </div>

                                {passwordStatus && (
                                    <div className={`p-3 rounded-lg text-sm ${passwordStatus.type === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>
                                        {passwordStatus.message}
                                    </div>
                                )}

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => { setShowChangePassword(false); setPasswordStatus(null); }}
                                        className="flex-1 py-2 rounded-lg border border-[hsl(var(--border))] text-[hsl(var(--text-secondary))] hover:bg-white/5 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={changingPassword}
                                        className="flex-1 py-2 rounded-lg bg-[hsl(var(--primary))] text-black font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                                    >
                                        {changingPassword ? 'Updating...' : 'Update Password'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
