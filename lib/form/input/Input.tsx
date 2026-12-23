import React, { useId, useState } from 'react';
import { useSelector } from '@tanstack/react-form';

import { useFieldContext } from '../../hooks/form-context';
import { Button } from '../../general/button';
import { ElementWrapper } from '../wrapper/ElementWrapper';
import type { InputActionProps, InputProps } from './Input.types';

const theme = {
    action: {
        button: 'min-w-[30px] min-h-[30px]',
        iconWrapper: 'min-w-[30px] min-h-[30px] flex justify-center',
        icon: 'w-xl',
        leftWrapper: 'flex flex-row border-r',
        rightWrapper: 'flex flex-row border-l'
    },
    input: 'flex-1 focus:outline-none px-md min-h-[30px]'
} as const;

const InputAction: React.FC<InputActionProps> = ({ 'data-testid': dataTestId, _idx, _position, ...props }) => {
    const [processing, setProcessing] = useState(false);

    const handleClick = async () => {
        if (props.onClick) {
            setProcessing(true);
            try {
                await props.onClick();
            } finally {
                setProcessing(false);
            }
        }
    };

    if (!props.onClick) {
        const Icon = props.icon;
        return (
            <div className={theme.action.iconWrapper}>
                <Icon
                    className={theme.action.icon}
                    title={props.title}
                    data-testid={dataTestId ? `${dataTestId}_${_position}_action_${_idx}` : undefined}
                />
            </div>
        );
    }

    return (
        <Button
            key={props.title}
            variant='transparent'
            showChildren={false}
            icon={props.icon}
            onClick={handleClick}
            disabled={processing || props.disabled}
            additionalClassName={theme.action.button}
            data-testid={dataTestId ? `${dataTestId}_${_position}_action_${_idx}` : undefined}
        >
            {props.title}
        </Button>
    );
};

/**
 * Input component that renders as HTMLInputElement element wrapped by parent div
 * containing optional label and error message.
 */
export const Input: React.FC<InputProps> = ({ id, startAction, endAction, label, hint, error, 'data-testid': dataTestId, ...props }) => {
    const _id = useId();
    const inputId = id || `input-${_id}`;

    const field = useFieldContext<string | number | null>();
    const rawErrors = useSelector(field.store, (state) => state.meta.errors);
    const isTouched = useSelector(field.store, (state) => state.meta.isTouched);
    const errors = isTouched
        ? rawErrors.map((e) => (typeof e === 'string' ? e : e?.message)).filter((e): e is string => typeof e === 'string' && e.length > 0)
        : [];

    const startActionsArray = Array.isArray(startAction) ? startAction : startAction ? [startAction] : [];
    const endActionsArray = Array.isArray(endAction) ? endAction : endAction ? [endAction] : [];

    return (
        <ElementWrapper
            label={label}
            hint={hint}
            error={error ?? errors}
            required={props.required}
            disabled={props.disabled}
            elementId={inputId}
            data-testid={dataTestId}
        >
            {startActionsArray.length > 0 && (
                <div className={theme.action.leftWrapper}>
                    {startActionsArray.map((action, idx) => (
                        <InputAction
                            {...action}
                            key={`${action.title}_${idx}`}
                            disabled={action.disabled || props.disabled}
                            data-testid={dataTestId}
                            _idx={idx}
                            _position='start'
                        />
                    ))}
                </div>
            )}
            <input
                className={theme.input}
                {...props}
                data-testid={dataTestId}
                name={field.name}
                value={field.state.value ?? ''}
                onChange={(e) => {
                    if (props.type === 'number') {
                        const value = e.currentTarget.valueAsNumber;
                        field.handleChange(Number.isNaN(value) ? null : value);
                    } else {
                        field.handleChange(e.currentTarget.value);
                    }
                }}
                onBlur={field.handleBlur}
                id={inputId}
            />
            {endActionsArray.length > 0 && (
                <div className={theme.action.rightWrapper}>
                    {endActionsArray.map((action, idx) => (
                        <InputAction
                            {...action}
                            key={`${action.title}_${idx}`}
                            disabled={action.disabled || props.disabled}
                            data-testid={dataTestId}
                            _idx={idx}
                            _position='end'
                        />
                    ))}
                </div>
            )}
        </ElementWrapper>
    );
};
