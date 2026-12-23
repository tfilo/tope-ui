import type { PropsWithChildren } from 'react';

import type { Icon } from '../../common/Icon';
import type { ButtonProps } from '../../general/button/Button.types';

export type PageAction = {
    label: string;
    icon: Icon;
    onClick: NonNullable<ButtonProps<'button'>['onClick']>;
    disabled?: boolean;
    /** Defaults to primary. */
    variant?: ButtonProps<'button'>['variant'];
    /** Defaults to true. Set false for an icon-only button. */
    showChildren?: ButtonProps<'button'>['showChildren'];
};

/**
 * Page props containing title and children, optionally is possible to change type of title from h1 to another h1-6 elements
 */
export type PageProps = PropsWithChildren<{
    title?: string;
    // Header element to use, defaults to h1
    titleType?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    onBack?: () => void | Promise<void>;
    /** Buttons displayed beside the title. On small screens a single button shows only its icon, multiple buttons move into a menu. */
    actions?: PageAction[];
    /** Optional attribute for Playwright testing */
    'data-testid'?: string;
}>;
