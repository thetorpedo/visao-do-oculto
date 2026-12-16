import type { ReactNode } from "react";

interface PaperDivProps {
    children: ReactNode;
    className?: string;
}

export default function PaperDiv({ children, className = "" }: PaperDivProps) {
    return (
        <div className="relative group h-full w-full min-w-0">
            <div
                className={`relative flex flex-col min-w-0 z-10 w-full p-3.5 sm:p-5 h-full shadow-lg bg-[linear-gradient(rgba(249,249,249,0.5),rgba(249,249,249,0.5)),url(/assets/paper.png)] dark:bg-[#1e2220] dark:bg-none bg-repeat bg-size-[30%] border border-gray-300 dark:border-zinc-700/80 dark:text-zinc-100 ${className}`}
            >
                {children}
            </div>

            <div className="absolute top-1/2 left-1/2 z-0 h-full w-full -translate-x-1/2 -translate-y-1/2 rotate-[0.5deg] sm:rotate-1 p-1 bg-[linear-gradient(rgba(139,139,139,0.4),rgba(139,139,139,0.2)),url(/assets/paper.png)] shadow-[0_0_15px_rgba(0,0,0,0.15)] bg-repeat bg-size-[30%] pointer-events-none dark:hidden" />
        </div>
    );
}
