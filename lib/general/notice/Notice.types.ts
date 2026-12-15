export interface NoticeProps {
    /** Content of the notice */
    children: React.ReactNode;
    /** Variant of the notice, defaults to 'info' */
    variant?: 'info' | 'success' | 'warning' | 'danger';
    /** Optional attribute for Playwright testing */
    'data-testid'?: string;
}
