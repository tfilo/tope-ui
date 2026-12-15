import { ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';

import type { NoticeProps } from './Notice.types';

const theme = {
    base: 'flex items-start gap-md rounded-md px-lg py-md',
    variant: {
        info: 'bg-primary-extra-light',
        success: 'bg-success-light',
        warning: 'bg-warning-light',
        danger: 'bg-danger-light'
    },
    icon: {
        base: 'h-[20px] w-[20px] shrink-0',
        color: {
            info: 'stroke-primary',
            success: 'stroke-success',
            warning: 'stroke-warning',
            danger: 'stroke-danger'
        }
    },
    content: 'min-w-0 flex-1 wrap-anywhere'
} as const;

export const Notice: React.FC<NoticeProps> = ({ children, variant = 'info', 'data-testid': dataTestId }) => {
    const Icon = variant === 'warning' || variant === 'danger' ? ExclamationTriangleIcon : InformationCircleIcon;

    return (
        <div
            className={`${theme.base} ${theme.variant[variant]}`}
            data-testid={dataTestId}
        >
            <Icon
                aria-hidden='true'
                className={`${theme.icon.base} ${theme.icon.color[variant]}`}
            />
            <div className={theme.content}>{children}</div>
        </div>
    );
};
