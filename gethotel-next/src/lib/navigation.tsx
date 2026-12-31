'use client';

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import NextLink from 'next/link';
import { useRouter as useNextRouter, usePathname, useSearchParams as useNextSearchParams, useParams as useNextParams } from 'next/navigation';

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
    to?: string | { pathname?: string; search?: string; hash?: string };
    href?: string;
    replace?: boolean;
    scroll?: boolean;
    children?: React.ReactNode;
    className?: string;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
    target?: string;
    rel?: string;
    title?: string;
}

const SUPPORTED_LANGS = new Set([
    'en', 'hi', 'es', 'fr', 'it', 'de', 'zh', 'ja', 'ar', 'ru', 'pt',
    'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'ur'
]);

const SKIP_LANG_PREFIXES = ['/controlhub', '/admin', '/superadmin', '/partner-dashboard', '/api', '/_next'];

function getActiveLang(currentPathname?: string, useClientStorage = true): string {
    const path = useClientStorage && typeof window !== 'undefined'
        ? (window.location.pathname || currentPathname || '')
        : (currentPathname || '');
    const firstSeg = path.split('/').filter(Boolean)[0]?.toLowerCase();
    if (firstSeg && SUPPORTED_LANGS.has(firstSeg)) {
        return firstSeg;
    }
    if (useClientStorage && typeof window !== 'undefined') {
        try {
            const saved = localStorage.getItem('user-language')?.toLowerCase();
            if (saved && SUPPORTED_LANGS.has(saved)) return saved;
        } catch { }
    }
    return 'en';
}

function withLangPrefix(url: string, currentPathname?: string, useClientStorage = true): string {
    if (!url || typeof url !== 'string') return url;
    if (/^(https?:|mailto:|tel:|#)/i.test(url)) return url;
    const normalized = url.startsWith('/') ? url : `/${url}`;
    const firstSeg = normalized.split('/').filter(Boolean)[0]?.toLowerCase();
    if (firstSeg && SUPPORTED_LANGS.has(firstSeg)) return normalized;
    if (SKIP_LANG_PREFIXES.some(p => normalized === p || normalized.startsWith(`${p}/`))) return normalized;
    const lang = getActiveLang(currentPathname, useClientStorage);
    return normalized === '/' ? `/${lang}/` : `/${lang}${normalized}`;
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(({ to, href, children, ...props }, ref) => {
    const [mounted, setMounted] = useState(false);
    useEffect(() => { setMounted(true); }, []);
    let currentPath = '';
    try {
        currentPath = usePathname() || '';
    } catch { }
    let finalHref = href || '/';
    if (to) {
        if (typeof to === 'string') {
            finalHref = to;
        } else {
            finalHref = `${to.pathname || ''}${to.search || ''}${to.hash || ''}` || '/';
        }
    }
    finalHref = withLangPrefix(finalHref, currentPath, mounted);
    // Prefixed locale routes (/en/..., /fr/...) are served via .htaccess rewrites, not src/app/[lang]/,
    // so NextLink RSC client-side routing fails on them; use native <a> navigation for reliable routing.
    if (/^\/(en|hi|es|fr|it|de|zh|ja|ar|ru|pt|bn|ta|te|mr|gu|kn|ml|pa|ur)(\/|$)/i.test(finalHref)) {
        return (
            <a ref={ref} href={finalHref} {...props}>
                {children}
            </a>
        );
    }
    return (
        <NextLink ref={ref} href={finalHref} {...props}>
            {children}
        </NextLink>
    );
});

Link.displayName = 'Link';

export function useNavigate() {
    const router = useNextRouter();
    let currentPath = '';
    try {
        currentPath = usePathname() || '';
    } catch { }
    return useCallback((to: string | number, options?: { replace?: boolean }) => {
        if (typeof to === 'number') {
            if (to === -1 && typeof window !== 'undefined') {
                window.history.back();
            } else if (to === 1 && typeof window !== 'undefined') {
                window.history.forward();
            }
            return;
        }
        const target = withLangPrefix(to, currentPath);
        if (typeof window !== 'undefined' && /^\/(en|hi|es|fr|it|de|zh|ja|ar|ru|pt|bn|ta|te|mr|gu|kn|ml|pa|ur)(\/|$)/i.test(target)) {
            if (options?.replace) {
                window.location.replace(target);
            } else {
                window.location.assign(target);
            }
            return;
        }
        if (options?.replace) {
            router.replace(target);
        } else {
            router.push(target);
        }
    }, [router, currentPath]);
}

export function useLocation() {
    let pathname = '/';
    try {
        pathname = usePathname() || '/';
    } catch {
        if (typeof window !== 'undefined') pathname = window.location.pathname;
    }

    let search = '';
    try {
        const searchParams = useNextSearchParams();
        search = searchParams?.toString() ? `?${searchParams.toString()}` : '';
    } catch {
        if (typeof window !== 'undefined') search = window.location.search;
    }

    const hash = typeof window !== 'undefined' ? window.location.hash : '';

    return {
        pathname,
        search,
        hash,
        state: null,
        key: 'default'
    };
}

export function useParams<T extends Record<string, string | string[]> = Record<string, string>>(): T {
    try {
        const params = useNextParams();
        return (params || {}) as T;
    } catch {
        return {} as T;
    }
}

export function useSearchParams(): [URLSearchParams, (params: URLSearchParams | Record<string, string>) => void] {
    let nextSearchParams: any = null;
    try {
        nextSearchParams = useNextSearchParams();
    } catch {
        // Fallback for SSR prerender without suspense
    }

    const router = useNextRouter();
    let pathname = '/';
    try {
        pathname = usePathname() || '/';
    } catch {
        if (typeof window !== 'undefined') pathname = window.location.pathname;
    }

    const current = useMemo(() => {
        if (nextSearchParams) {
            return new URLSearchParams(nextSearchParams.toString());
        }
        if (typeof window !== 'undefined') {
            return new URLSearchParams(window.location.search);
        }
        return new URLSearchParams('');
    }, [nextSearchParams]);

    const setSearchParams = useCallback((newParams: URLSearchParams | Record<string, string>) => {
        const p = new URLSearchParams(newParams as any);
        const query = p.toString();
        router.push(`${pathname}${query ? `?${query}` : ''}`);
    }, [pathname, router]);

    return [current, setSearchParams];
}

export const Navigate: React.FC<{ to: string; replace?: boolean }> = ({ to, replace }) => {
    const router = useNextRouter();
    useEffect(() => {
        const target = withLangPrefix(to);
        if (replace) {
            router.replace(target);
        } else {
            router.push(target);
        }
    }, [to, replace, router]);
    return null;
};

export function Outlet() {
    return null;
}
