import React, { useEffect, useId, useMemo } from 'react';
import { ArrowUpTrayIcon } from '@heroicons/react/16/solid';

import { localization } from '../../utils/constants';
import { isNotBlank } from '../../utils/string-utils';
import { Button, Tag } from '../../general';
import { ElementWrapper } from '../wrapper/ElementWrapper';
import type { FileInputProps } from './FileInput.types';
import { useFieldContext } from '../../hooks/form-context';
import { useSelector } from '@tanstack/react-form';

const theme = {
    action: {
        button: 'min-w-[30px] min-h-[30px]',
        clearButton: 'min-w-[30px] min-h-[30px] border-transparent! rounded-none! outline-none! focus:bg-danger-dark!',
        iconWrapper: 'min-w-[30px] min-h-[30px] flex justify-center',
        icon: 'w-xl',
        rightWrapper: 'flex flex-row border-l'
    },
    input: 'flex-1 focus:outline-none min-h-[30px]'
} as const;

/**
 * FileInput component that renders as HTMLDivElement element wrapped by parent div
 * containing optional label and error message. Internally uses hidden file input to handle file selection and displays selected files as tags.
 * Supports both single and multiple file selection.
 */
export const FileInput: React.FC<FileInputProps> = ({
    id,
    label,
    hint,
    error,
    accept,
    multiple,
    disabled,
    required,
    readOnly,
    'data-testid': dataTestId,
    'aria-label': ariaLabel
}) => {
    const _id = useId();
    const hiddenFileInputRef = React.useRef<HTMLInputElement | null>(null);
    const baseId = id || _id;
    const inputId = `file-input-${baseId}`;
    const hasLabel = isNotBlank(label);
    const hasExternalError = isNotBlank(error);

    const field = useFieldContext<File | File[] | null>();
    const rawErrors = useSelector(field.store, (state) => state.meta.errors);
    const isTouched = useSelector(field.store, (state) => state.meta.isTouched);
    const errors = useMemo(
        () =>
            isTouched
                ? rawErrors
                      .map((e) => (typeof e === 'string' ? e : e?.message))
                      .filter((e): e is string => typeof e === 'string' && e.length > 0)
                : [],
        [isTouched, rawErrors]
    );

    const handleSelect = () => {
        hiddenFileInputRef.current?.click();
    };

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.currentTarget.files) {
            const files = Array.from(event.currentTarget.files);

            // Keep the selection in form state so the same files can be selected again.
            event.currentTarget.value = '';
            field.handleChange(multiple ? files : (files[0] ?? null));
        }
    };

    const inputValue = Array.isArray(field.state.value) ? field.state.value : field.state.value instanceof File ? [field.state.value] : [];

    const handleRemoveFile = (fileToRemove: File) => {
        if (multiple && Array.isArray(field.state.value)) {
            const newValue = field.state.value.filter((file) => file !== fileToRemove);
            field.handleChange(newValue);
        } else if (!multiple && field.state.value instanceof File && field.state.value === fileToRemove) {
            field.handleChange(null);
        }
    };

    useEffect(() => {
        // Simulate accesibility behavior of native file input where clicking on label, hint or error message focuses the input element. This is needed as we are using div as main element instead of native input.
        const handleClick = () => {
            document.getElementById(inputId)?.focus();
        };
        document.getElementById(`${inputId}-label`)?.addEventListener('click', handleClick);
        document.getElementById(`${inputId}-hint`)?.addEventListener('click', handleClick);
        if (hasExternalError) {
            document.getElementById(`${inputId}-error-0`)?.addEventListener('click', handleClick);
        }
        errors.forEach((_, idx) => {
            document.getElementById(`${inputId}-error-${idx}`)?.addEventListener('click', handleClick);
        });
        return () => {
            document.getElementById(`${inputId}-label`)?.removeEventListener('click', handleClick);
            document.getElementById(`${inputId}-hint`)?.removeEventListener('click', handleClick);
            document.getElementById(`${inputId}-error-0`)?.removeEventListener('click', handleClick);
            errors.forEach((_, idx) => {
                document.getElementById(`${inputId}-error-${idx}`)?.removeEventListener('click', handleClick);
            });
        };
    }, [inputId, hint, hasExternalError, errors]);

    const labeledByArr = [];
    if (hasLabel) {
        labeledByArr.push(`${inputId}-label`);
    }
    if (hasExternalError) {
        labeledByArr.push(`${inputId}-error-0`);
    }
    errors.forEach((_, idx) => {
        labeledByArr.push(`${inputId}-error-${idx}`);
    });
    const labeledBy = labeledByArr.length > 0 ? labeledByArr.join(' ') : undefined;

    return (
        <ElementWrapper
            label={label}
            hint={hint}
            error={error ?? errors}
            required={required}
            disabled={disabled}
            elementId={inputId}
            data-testid={dataTestId}
        >
            <div
                className={theme.input}
                id={inputId}
                role='textbox'
                aria-label={ariaLabel}
                aria-labelledby={labeledBy}
                aria-describedby={isNotBlank(hint) ? `${inputId}-hint` : undefined}
                aria-required={required}
                tabIndex={0}
                onBlur={field.handleBlur}
                data-testid={dataTestId}
            >
                {inputValue.map((option, idx) => (
                    <Tag
                        key={option.name}
                        label={option.name}
                        disabled={disabled}
                        onRemove={readOnly ? undefined : () => handleRemoveFile(option)}
                        data-testid={dataTestId ? `${dataTestId}_tag_${idx}` : undefined}
                    />
                ))}
            </div>
            <input
                type='file'
                name={field.name}
                className='hidden'
                ref={hiddenFileInputRef}
                onChange={handleChange}
                accept={accept}
                multiple={multiple}
                disabled={disabled}
                data-testid={dataTestId ? `${dataTestId}_hidden-input` : undefined}
            />
            <div className={theme.action.rightWrapper}>
                <Button
                    variant='transparent'
                    showChildren={false}
                    icon={ArrowUpTrayIcon}
                    onClick={handleSelect}
                    disabled={disabled || readOnly}
                    additionalClassName={theme.action.button}
                    onBlur={field.handleBlur}
                    data-testid={dataTestId ? `${dataTestId}_btn` : undefined}
                >
                    {localization.selectFile}
                </Button>
            </div>
        </ElementWrapper>
    );
};
