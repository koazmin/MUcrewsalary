import Image from 'next/image';
import Link from 'next/link';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen flex flex-col">
            <header className="sticky top-0 z-[9999] w-full border-b border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] backdrop-blur supports-[backdrop-filter]:bg-[hsl(var(--bg-secondary))/0.6]">
                <div className="container flex h-16 items-center px-4">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="relative h-10 w-10 overflow-hidden rounded-md">
                            <Image
                                src="/logo-new.jpg"
                                alt="Mahar Unity"
                                fill
                                className="object-cover"
                                priority
                            />
                        </div>
                        <span className="font-bold text-white">
                            Mahar Unity
                        </span>
                    </Link>
                </div>
            </header>
            <main className="flex-1">
                {children}
            </main>
        </div>
    );
}
