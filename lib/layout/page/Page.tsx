import type { ElementType } from 'react';
import { ChevronLeftIcon, EllipsisVerticalIcon } from '@heroicons/react/16/solid';

import { isNotBlank } from '../../utils';
import { localization } from '../../utils/constants';
import { Button, Dropdown } from '../../general';
import type { PageProps } from './Page.types';

const theme = {
    page: 'flex flex-1 flex-col gap-lg p-lg pt-xl tablet:pt-3xl',
    header: 'flex items-center justify-end gap-sm tablet:gap-md desktop:gap-lg',
    heading: 'flex min-w-0 flex-1 items-center gap-sm tablet:gap-md desktop:gap-lg',
    title: 'min-w-0 wrap-break-word text-headline-1',
    actions: (hasMenu: boolean) => `ml-auto flex shrink-0 flex-row gap-md ${hasMenu ? 'max-mobile:hidden' : ''}`,
    singleAction: 'min-w-[32px] min-h-[32px] max-mobile:min-w-[32px] max-mobile:px-none',
    singleActionLabel: 'text-inherit max-mobile:hidden',
    actionsMenu: 'tope-ui-page-actions ml-auto shrink-0 mobile:hidden'
} as const;

/**
 * Page component renders as HTMLDivElement element with body, optional title, back button and actions
 */
export const Page: React.FC<PageProps> = ({ children, title, titleType = 'h1', onBack, actions, 'data-testid': dataTestId }) => {
    const hasTitle = isNotBlank(title);
    const hasActions = actions !== undefined && actions.length > 0;
    // On small screens multiple actions are replaced by a menu, a single action shows only its icon.
    const hasMenu = hasActions && actions.length > 1;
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
                        <div className={theme.actions(hasMenu)}>
                            {actions.map((action, index) => (
                                <Button
                                    key={index}
                                    icon={action.icon}
                                    onClick={action.onClick}
                                    disabled={action.disabled}
                                    variant={action.variant ?? 'primary'}
                                    data-testid={dataTestId ? `${dataTestId}_action_${index}` : undefined}
                                    showChildren={action.showChildren}
                                    title={hasMenu ? undefined : action.label}
                                    additionalClassName={hasMenu ? undefined : theme.singleAction}
                                >
                                    {hasMenu ? action.label : <span className={theme.singleActionLabel}>{action.label}</span>}
                                </Button>
                            ))}
                        </div>
                    )}
                    {hasMenu && (
                        <div className={theme.actionsMenu}>
                            <Dropdown
                                showChevron={false}
                                buttonProps={{ icon: EllipsisVerticalIcon, variant: 'outline', title: localization.actions }}
                                options={actions.map(({ label, icon, disabled, onClick }) => ({ label, icon, disabled, onClick }))}
                                data-testid={dataTestId ? `${dataTestId}_actions` : undefined}
                            />
                        </div>
                    )}
                </div>
            )}
            {children}
        </div>
    );
};
