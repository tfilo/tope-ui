import type { InputHTMLAttributes } from 'react';
import type { Icon } from '../../common/Icon';

export interface InputActionProps {
    /** IDX, internal prop */
    _idx: number;
    /** Position, internal prop */
    _position: 'start' | 'end';
    /** Icon element */
    icon: Icon;
    /** Optional method to handle click on icon */
    onClick?: () => void | Promise<void>;
    /** Title for better accesibility */
    title: string;
    /** Allows to disable click action */
    disabled?: boolean;
    /** Optional attribute for Playwright testing */
    'data-testid'?: string;
}

interface BaseProps {
    /** Native input type. 'number' stores number | null (empty or invalid); other types store strings. */
    type?: InputHTMLAttributes<HTMLInputElement>['type'];
    /** Optional label for input component */
    label?: string;
    /** Optional hint displayed below the component, above any error messages */
    hint?: string;
    /** Optional error message for input component, if not blank, all input is in danger color */
    error?: string;
    /** Optional buttons or icons at start of input */
    startAction?: Array<Omit<InputActionProps, '_idx' | '_position'>> | Omit<InputActionProps, '_idx' | '_position'>;
    /** Optional buttons or icons at end of input */
    endAction?: Array<Omit<InputActionProps, '_idx' | '_position'>> | Omit<InputActionProps, '_idx' | '_position'>;
    /** Optional attribute for Playwright testing */
    'data-testid'?: string;
}

export interface InputProps
    extends Omit<InputHTMLAttributes<HTMLInputElement>, keyof BaseProps | 'value' | 'onChange' | 'onBlur' | 'name'>, BaseProps {}
