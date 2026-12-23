import { useMemo } from 'react';

interface VisitorQrBadgeProps {
    code: string;
    token: string;
    size?: number;
}

/** Deterministic SVG matrix badge for visitor pass verification at the gate. */
export function VisitorQrBadge({ code, token, size = 160 }: VisitorQrBadgeProps) {
    const cells = useMemo(() => {
        const grid = 21;
        const seedSource = `${code}:${token}`;
        let hash = 2166136261;
        for (let i = 0; i < seedSource.length; i++) {
            hash ^= seedSource.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }

        const isFinder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7);

        const isFinderFilled = (r: number, c: number, originR: number, originC: number) => {
            const dr = r - originR;
            const dc = c - originC;
            if (dr === 0 || dr === 6 || dc === 0 || dc === 6) {
                return true;
            }
            return dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        };

        const rects: { x: number; y: number }[] = [];
        for (let r = 0; r < grid; r++) {
            for (let c = 0; c < grid; c++) {
                let filled = false;
                if (r < 7 && c < 7) {
                    filled = isFinderFilled(r, c, 0, 0);
                } else if (r < 7 && c >= grid - 7) {
                    filled = isFinderFilled(r, c, 0, grid - 7);
                } else if (r >= grid - 7 && c < 7) {
                    filled = isFinderFilled(r, c, grid - 7, 0);
                } else if (!isFinder(r, c)) {
                    hash ^= (r * 31 + c * 17) & 0xff;
                    hash = Math.imul(hash, 16777619);
                    filled = (hash >>> 0) % 10 < 5;
                }

                if (filled) {
                    rects.push({ x: c, y: r });
                }
            }
        }
        return rects;
    }, [code, token]);

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 21 21"
            shapeRendering="crispEdges"
            role="img"
            aria-label={`Visitor pass QR code for ${code}`}
            className="rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-slate-200/80"
        >
            <rect width="21" height="21" fill="#ffffff" />
            {cells.map((cell, idx) => (
                <rect key={idx} x={cell.x} y={cell.y} width="1" height="1" fill="#0f172a" />
            ))}
        </svg>
    );
}
