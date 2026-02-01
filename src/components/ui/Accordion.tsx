import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface AccordionProps {
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
    icon?: React.ReactNode;
    rightElement?: React.ReactNode;
}

export function Accordion({ title, children, defaultOpen = false, icon, rightElement }: AccordionProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border border-[hsl(var(--border))] rounded-xl overflow-hidden bg-[hsl(var(--bg-secondary))] transition-all duration-300">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                type="button"
            >
                <div className="flex items-center gap-3">
                    {icon && <span className="text-[hsl(var(--primary))]">{icon}</span>}
                    <h3 className="font-semibold text-lg">{title}</h3>
                </div>
                <div className="flex items-center gap-4">
                    {rightElement && <div>{rightElement}</div>}
                    <div className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                        <ChevronDown size={20} className="text-gray-400" />
                    </div>
                </div>
            </button>
            <div
                className={`transition-all duration-300 ease-in-out overflow-hidden ${isOpen ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'
                    }`}
            >
                <div className="p-4 pt-0 border-t border-[hsl(var(--border))] mt-2">
                    <div className="pt-4">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
