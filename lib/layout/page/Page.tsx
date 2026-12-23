import type { ElementType } from 'react';
import { ChevronLeftIcon } from '@heroicons/react/16/solid';

import { isNotBlank } from '../../utils';
import { localization } from '../../utils/constants';
import { Button } from '../../general';
import type { PageProps } from './Page.types';

const theme = {
    page: 'flex flex-1 flex-col gap-lg p-lg pt-xl tablet:pt-3xl',
    header: 'flex flex-wrap items-center justify-end gap-md mobile:flex-nowrap mobile:gap-lg',
    heading: 'flex flex-1 items-center gap-lg mobile:min-w-0',
    title: 'text-headline-1',
    // On mobile the buttons are direct items of the wrapping header, so icon-only ones stay beside the title.
    actions: 'contents mobile:ml-auto mobile:flex mobile:shrink-0 mobile:flex-row mobile:gap-md',
    actionBtn: (showChildren: boolean) => `min-w-[32px] min-h-[32px] ${showChildren ? 'max-mobile:order-1' : ''}`
} as const;

/**
 * Page component renders as HTMLDivElement element with body, optional title, back button and actions
 */
export const Page: React.FC<PageProps> = ({ children, title, titleType = 'h1', onBack, actions, 'data-testid': dataTestId }) => {
    const hasTitle = isNotBlank(title);
    const hasActions = actions !== undefined && actions.length > 0;
    const Title: ElementType = titleType;

    return (
        <div
            className={theme.page}
            data-testid={dataTestId}
        >
            {(hasTitle || onBack || hasActions) && (
                <div className={theme.header}>
                    {(hasTitle || onBack) && (
                        <div className={theme.heading}>
                            {onBack && (
                                <Button
                                    icon={ChevronLeftIcon}
                                    variant='transparent'
                                    showChildren={false}
                                    onClick={onBack}
                                    data-testid={dataTestId ? `${dataTestId}_back` : undefined}
                                >
                                    {localization.back}
                                </Button>
                            )}
                            {hasTitle && (
                                <Title
                                    className={theme.title}
                                    data-testid={dataTestId ? `${dataTestId}_title` : undefined}
                                >
                                    {title}
                                </Title>
                            )}
                        </div>
                    )}
                    {hasActions && (
                        <div className={theme.actions}>
                            {actions.map((action, index) => (
                                <Button
                                    key={index}
                                    icon={action.icon}
                                    onClick={action.onClick}
                                    disabled={action.disabled}
                                    variant={action.variant ?? 'primary'}
                                    data-testid={dataTestId ? `${dataTestId}_action_${index}` : undefined}
                                    showChildren={action.showChildren}
                                    additionalClassName={theme.actionBtn(action.showChildren ?? true)}
                                >
                                    {action.label}
                                </Button>
                            ))}
                        </div>
                    )}
                </div>
            )}
            {children}
        </div>
    );
};
