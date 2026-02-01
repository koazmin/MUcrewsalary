'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, FileUp, Save, LogOut } from 'lucide-react';
import styles from './admin.module.css';

export default function AdminDashboard() {
    const router = useRouter();
    const [file, setFile] = useState<File | null>(null);
    const [previewData, setPreviewData] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [stats, setStats] = useState<{ totalUsers: number; totalRecords: number; uniqueMonths: string[] } | null>(null);
    const [selectedMonth, setSelectedMonth] = useState('');
    const [records, setRecords] = useState<any[]>([]);
    const [loadingRecords, setLoadingRecords] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetch('/api/admin/stats')
            .then(res => res.json())
            .then(data => {
                if (!data.error) setStats(data);
            })
            .catch(console.error);
    }, []);

    const fetchRecords = async (month: string) => {
        setSelectedMonth(month);
        if (!month) {
            setRecords([]);
            return;
        }

        setLoadingRecords(true);
        try {
            const res = await fetch(`/api/admin/records?month=${encodeURIComponent(month)}`);
            const data = await res.json();
            if (data.records) {
                setRecords(data.records);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingRecords(false);
        }
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            await parseFile(selectedFile);
        }
    };

    const parseFile = async (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('action', 'parse'); // Just parse, don't save yet

        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });
            const result = await res.json();
            if (result.success) {
                setPreviewData(result.data.slice(0, 5)); // Show first 5 rows
                setMessage('File parsed successfully. Review data below.');
            } else {
                setMessage('Error parsing file: ' + result.error);
            }
        } catch (error) {
            setMessage('Error uploading file');
        }
    };

    const handleSave = async () => {
        if (!file) return;
        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('action', 'save');

        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });
            const result = await res.json();
            if (result.success) {
                setMessage('Salary data saved successfully!');
                setFile(null);
                setPreviewData([]);
            } else {
                setMessage('Error saving data: ' + result.error);
            }
        } catch (error) {
            setMessage('Error saving data');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
    };

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div>
                    <h1 className={`${styles.title} title-gradient`}>Admin Dashboard</h1>
                    <p style={{ color: 'var(--text-secondary)' }}>Upload monthly salary sheets</p>
                </div>
                <button onClick={handleLogout} className={styles.logoutButton}>
                    <LogOut size={18} /> Logout
                </button>
            </header>


            {stats && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                    <div className={`${styles.card} glass`} style={{ padding: '1.5rem' }}>
                        <h3 className={styles.sectionTitle}>Total Crew</h3>
                        <p className={styles.statValue}>{stats.totalUsers}</p>
                    </div>
                    <div className={`${styles.card} glass`} style={{ padding: '1.5rem' }}>
                        <h3 className={styles.sectionTitle}>Total Records</h3>
                        <p className={styles.statValue}>{stats.totalRecords}</p>
                    </div>
                    <div className={`${styles.card} glass`} style={{ padding: '1.5rem' }}>
                        <h3 className={styles.sectionTitle}>Uploaded Months</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                            {stats.uniqueMonths.map(m => (
                                <span key={m} style={{ background: 'hsla(var(--primary), 0.1)', color: 'hsl(var(--primary))', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.875rem' }}>
                                    {m}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className={`${styles.card} glass`} style={{ marginBottom: '2rem' }}>
                <h2 className={styles.sectionTitle} style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>Salary Data Registry</h2>

                <div style={{ marginBottom: '1rem' }}>
                    <label style={{ marginRight: '1rem', fontWeight: 500 }}>Select Month:</label>
                    <select
                        value={selectedMonth}
                        onChange={(e) => fetchRecords(e.target.value)}
                        style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                    >
                        <option value="">-- Choose Month --</option>
                        {stats?.uniqueMonths.map(m => (
                            <option key={m} value={m}>{m}</option>
                        ))}
                    </select>
                </div>

                {loadingRecords ? (
                    <p>Loading records...</p>
                ) : records.length > 0 ? (
                    <div style={{ overflowX: 'auto', maxHeight: '500px' }}>
                        <table className={styles.previewTable}>
                            <thead>
                                <tr>
                                    {/* Dynamically get headers from first record's data + metadata */}
                                    <th>CDC</th>
                                    {Object.keys(records[0].data).map(key => (
                                        <th key={key}>{key}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {records.map((r, i) => (
                                    <tr key={r.id || i}>
                                        <td>{r.cdc}</td>
                                        {Object.values(r.data).map((val: any, j) => (
                                            <td key={j}>{String(val)}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : selectedMonth ? (
                    <p style={{ color: 'var(--text-secondary)' }}>No records found for this month.</p>
                ) : (
                    <p style={{ color: 'var(--text-secondary)' }}>Select a month to view details.</p>
                )}
            </div>

            <div className={`${styles.card} glass`}>
                {!file ? (
                    <div
                        className={styles.uploadZone}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <FileUp size={48} color="hsl(var(--primary))" />
                        <p className={styles.uploadText}>Click to upload Excel File (.xlsx)</p>
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            hidden
                            ref={fileInputRef}
                            onChange={handleFileChange}
                        />
                    </div>
                ) : (
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                            <div style={{ padding: '0.5rem', background: 'hsla(var(--primary), 0.1)', borderRadius: '8px' }}>
                                <Upload size={24} color="hsl(var(--primary))" />
                            </div>
                            <div>
                                <h3 style={{ fontWeight: 600 }}>{file.name}</h3>
                                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                                    {(file.size / 1024).toFixed(2)} KB
                                </p>
                            </div>
                            <button
                                onClick={() => { setFile(null); setPreviewData([]); setMessage(''); }}
                                className={styles.secondaryButton}
                                style={{ marginLeft: 'auto', padding: '0.5rem' }}
                            >
                                Cancel
                            </button>
                        </div>

                        {message && <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: '8px', background: 'hsla(var(--primary), 0.1)', color: 'hsl(var(--primary))' }}>{message}</div>}

                        {previewData.length > 0 && (
                            <div style={{ overflowX: 'auto' }}>
                                <h4 style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Preview (First 5 rows)</h4>
                                <table className={styles.previewTable}>
                                    <thead>
                                        <tr>
                                            {Object.keys(previewData[0]).map((key) => (
                                                <th key={key}>{key}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {previewData.map((row, i) => (
                                            <tr key={i}>
                                                {Object.values(row).map((val: any, j) => (
                                                    <td key={j}>{String(val)}</td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className={styles.actions}>
                            <button
                                onClick={handleSave}
                                className={`${styles.button} ${styles.primaryButton}`}
                                disabled={loading}
                            >
                                {loading ? 'Saving...' : 'Confirm Upload'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
